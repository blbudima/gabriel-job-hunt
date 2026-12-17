// Locks the job tracker page with a password (StatiCrypt), using our own lock screen.
// Usage: node encrypt.js <in.html> <out.html> <salt-config.json>
// Key: JH_PASSWORD (the password) or JH_KEY (the hashed key from the share link).
// Optional: JH_TITLE, JH_BUTTON and JH_INSTR change the lock screen's text (used for extra pages);
// JH_REMEMBER gives the page its own saved-login slot (the owner pages use "hh_owner").
// The salt must stay the same across deploys, or saved logins and share links stop working.
const fs = require("fs");
const path = require("path");
const SR = path.join(__dirname, "node_modules/staticrypt");
const cryptoEngine = require(SR + "/lib/cryptoEngine.js");
const codec = require(SR + "/lib/codec.js");
const { buildStaticryptJS, genFile } = require(SR + "/cli/helpers.js");
const { encodeWithHashedPassword, decode } = codec.init(cryptoEngine);

(async () => {
  const [inFile, outFile, cfgFile] = process.argv.slice(2);
  const cfg = JSON.parse(fs.readFileSync(cfgFile, "utf8"));
  const salt = cfg.salt;
  if (!/^[0-9a-f]{32}$/.test(salt)) throw new Error("bad salt in " + cfgFile);
  let key = process.env.JH_KEY;
  if (!key) {
    if (!process.env.JH_PASSWORD) throw new Error("set JH_PASSWORD or JH_KEY");
    key = await cryptoEngine.hashPassword(process.env.JH_PASSWORD, salt);
  }
  const html = fs.readFileSync(inFile, "utf8");
  const msg = await encodeWithHashedPassword(html, key);
  // check it opens again with the same key before writing anything
  const back = await decode(msg, key, salt);
  if (!back.success || back.decoded !== html) throw new Error("round-trip check failed");
  genFile({
    is_remember_enabled: "true",
    js_staticrypt: buildStaticryptJS(),
    template_button: process.env.JH_BUTTON || "Open",
    template_color_primary: "",
    template_color_secondary: "",
    template_error: "That password didn't work. Check it and try again.",
    template_instructions: process.env.JH_INSTR || "The job hunt tracker for our family. Type the password to open it.",
    template_placeholder: "",
    template_remember: "Remember me on this device",
    template_title: process.env.JH_TITLE || "Gabriel's job hunt",
    template_toggle_show: "Show password",
    template_toggle_hide: "Hide password",
    staticrypt_config: {
      staticryptEncryptedMsgUniqueVariableName: msg,
      isRememberEnabled: true,
      rememberDurationInDays: 0,
      staticryptSaltUniqueVariableName: salt,
    },
  }, outFile, path.join(__dirname, "lock.html"));
  // JH_REMEMBER gives a page its own "remember me" slot, so the owner pages and the shared pages
  // (same site, different passwords) don't overwrite each other's saved login.
  if (process.env.JH_REMEMBER) {
    const p = process.env.JH_REMEMBER.replace(/[^a-z0-9_]/gi, "");
    let out = fs.readFileSync(outFile, "utf8");
    const n = (out.match(/"staticrypt_(expiration|passphrase)"/g) || []).length;
    if (n !== 2) throw new Error("remember keys not found in the lock screen");
    out = out.replace('"staticrypt_expiration"', '"' + p + '_expiration"').replace('"staticrypt_passphrase"', '"' + p + '_passphrase"');
    fs.writeFileSync(outFile, out);
  }
  if (process.env.JH_SHARE) console.log("KEY=" + key);
})().catch((e) => { console.error(e.message); process.exit(1); });
