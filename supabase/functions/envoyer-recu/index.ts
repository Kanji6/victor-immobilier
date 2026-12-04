// =====================================================================
// Fonction « envoyer-recu » (Supabase Edge Function)
// Envoie le reçu au locataire par e-mail (Resend) et par WhatsApp (API WhatsApp Business de Meta),
// puis enregistre le résultat dans la table « recus ».
// Appelée par l'espace agence juste après l'enregistrement d'un paiement ou d'un locataire.
// Les clés secrètes se règlent dans Supabase (Edge Functions > Secrets), jamais dans le site.
// =====================================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const env = (k: string) => Deno.env.get(k) ?? "";
const AGENCE = env("AGENCE_NOM") || "Victor Immobilier";
const SITE_URL = env("SITE_URL").replace(/\/$/, "");

const fcfa = (n: number | null) =>
  n == null ? "" : new Intl.NumberFormat("fr-FR").format(n).replace(/[  ]/g, " ") + " FCFA";
const dateFr = (iso: string) =>
  new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

// Numéros du Congo : on garde les chiffres et on ajoute 242 si l'indicatif manque.
function normaliserTel(t: string | null): string {
  const d = (t ?? "").replace(/\D/g, "");
  if (!d) return "";
  return d.startsWith("242") || d.length > 10 ? d : "242" + d;
}

async function envoyerEmail(to: string, sujet: string, texte: string, html: string) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env("MAIL_FROM"), to: [to], subject: sujet, text: texte, html }),
  });
  if (!r.ok) throw new Error(`e-mail : ${r.status} ${(await r.text()).slice(0, 200)}`);
}

// Message « modèle » WhatsApp (obligatoire pour écrire à un client qui n'a pas écrit dans les dernières 24 h).
// Le modèle doit être créé et approuvé dans Meta (voir GUIDE-GESTION-LOCATIVE.md) :
//   {{1}} nom · {{2}} numéro du reçu · {{3}} objet · {{4}} lien du reçu
async function envoyerWhatsApp(to: string, params: string[]) {
  const r = await fetch(`https://graph.facebook.com/v21.0/${env("WHATSAPP_PHONE_ID")}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env("WHATSAPP_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: env("WHATSAPP_TEMPLATE") || "recu_victor_immobilier",
        language: { code: env("WHATSAPP_TEMPLATE_LANG") || "fr" },
        components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }],
      },
    }),
  });
  if (!r.ok) throw new Error(`whatsapp : ${r.status} ${(await r.text()).slice(0, 200)}`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { recu_id } = await req.json();
    if (!recu_id) return json({ error: "recu_id manquant" }, 400);

    // Seul un agent autorisé (table « agents ») peut déclencher un envoi
    const appelant = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: estAgent } = await appelant.rpc("is_agent");
    if (estAgent !== true) return json({ error: "Accès refusé" }, 403);

    const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
    const { data: recu, error } = await db
      .from("recus").select("*, locataires(nom, telephone, email, bien)").eq("id", recu_id).single();
    if (error || !recu) return json({ error: "Reçu introuvable" }, 404);

    const loc = recu.locataires;
    const lien = SITE_URL ? `${SITE_URL}/gestion/recu.html?t=${recu.token}` : "";
    const objet = recu.type === "paiement"
      ? `votre paiement de ${fcfa(recu.montant)}${recu.periode ? " (" + recu.periode + ")" : ""}`
      : "votre enregistrement en tant que locataire";
    const sujet = recu.type === "paiement"
      ? `Reçu de paiement ${recu.numero} · ${AGENCE}`
      : `Attestation d'enregistrement ${recu.numero} · ${AGENCE}`;
    const texte =
      `Bonjour ${loc.nom},\n\n${AGENCE} confirme ${objet}, le ${dateFr(recu.date_operation)}.\n` +
      `Numéro du document : ${recu.numero}\n` + (lien ? `Consulter ou imprimer le reçu : ${lien}\n` : "") +
      `\nMerci de votre confiance.\n${AGENCE}`;
    const html =
      `<p>Bonjour ${esc(loc.nom)},</p><p>${esc(AGENCE)} confirme ${esc(objet)}, le ${esc(dateFr(recu.date_operation))}.</p>` +
      `<p><strong>Numéro du document :</strong> ${esc(recu.numero)}</p>` +
      (lien ? `<p><a href="${lien}">Consulter ou imprimer le reçu</a></p>` : "") +
      `<p>Merci de votre confiance.<br>${esc(AGENCE)}</p>`;

    const resultat: Record<string, string> = {};
    const details: string[] = [];

    // E-mail
    if (!loc.email) resultat.email = "non_demande";
    else if (!env("RESEND_API_KEY") || !env("MAIL_FROM")) { resultat.email = "echec"; details.push("e-mail : service non configuré"); }
    else {
      try { await envoyerEmail(loc.email, sujet, texte, html); resultat.email = "envoye"; }
      catch (e) { resultat.email = "echec"; details.push((e as Error).message); }
    }

    // WhatsApp
    const tel = normaliserTel(loc.telephone);
    if (!tel) resultat.whatsapp = "non_demande";
    else if (!env("WHATSAPP_TOKEN") || !env("WHATSAPP_PHONE_ID")) { resultat.whatsapp = "echec"; details.push("whatsapp : service non configuré"); }
    else {
      try { await envoyerWhatsApp(tel, [loc.nom, recu.numero, objet, lien || "(lien indisponible)"]); resultat.whatsapp = "envoye"; }
      catch (e) { resultat.whatsapp = "echec"; details.push((e as Error).message); }
    }

    await db.from("recus").update({
      envoi_email: resultat.email, envoi_whatsapp: resultat.whatsapp, envoi_detail: details.join(" | ") || null,
    }).eq("id", recu_id);

    return json({ email: resultat.email, whatsapp: resultat.whatsapp, detail: details });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
