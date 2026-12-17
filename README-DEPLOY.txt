DEPLOY ONLY FROM THIS FOLDER

1. Open this folder in VS Code.
2. In the VS Code terminal, run: firebase use pnp-itms-judging-system
3. In Firebase Console > Realtime Database > Rules, allow events/current_event
   to be read and written for the live event.
4. Run: firebase deploy --only hosting
5. Open the site and press Ctrl + Shift + R.

If the application shows "Firebase access is blocked by Realtime Database rules",
the website files are deployed correctly but Firebase rules are denying access.
