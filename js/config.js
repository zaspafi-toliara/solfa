/* config.js — settings you change yourself */
window.SF = window.SF || {};
SF.config = {
  // Paste here the Web app URL of the Apps Script (Deploy → Web app), it ends with /exec.
  // Leave empty ('') to use the app without login.
  loginUrl: 'https://script.google.com/macros/s/AKfycbynFxeEIrDVebZEFClRV4-lz2jAG3mc3dyqPZNWENtK0uEtVlw9qQLr13G98kc92XSu/exec',

  // A logged-in phone re-checks the login online after this many days
  // (so a blocked or expired person loses access). Offline it keeps working.
  recheckDays: 30
};
