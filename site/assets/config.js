// Public (browser-safe) Supabase settings. The publishable key can only call the
// read-only storefront_* functions; it cannot read the underlying tables.
window.STORE_CONFIG = {
  SUPABASE_URL: "https://axommwxevnfpljroejmc.supabase.co",
  SUPABASE_KEY: "sb_publishable_Nrj-QtMZ8utDCmYxaQf0Gw_lTB92ej9",
  CURRENCY: "Rs.",
  COUNTRY_CODE: "94" // used to turn 07xxxxxxxx into a WhatsApp / international number
};
