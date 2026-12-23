# Switching on the weekly league

1. Google Cloud (console.cloud.google.com): make a project called Netbuster and set up its sign-in screen.
2. Create two OAuth client IDs in that project:
   - **Android**: package `com.netbuster.draft`, SHA-1 `C3:CE:EB:F6:EF:27:A9:19:19:07:C6:F9:C9:87:48:28:53:0B:09:CF` (test builds). Add another later for the Play Store's own signing key.
   - **Web application**: no addresses needed. Copy its client ID.
3. Paste the web client ID into `config.php` here, and upload this folder to your hosting, for example `public_html/netbuster/`.
4. Put the same client ID, the address of `api.php` and the address of `privacy.html` into the game's `config.js`, then rebuild.
