/**
 * The policy shown inside the app. PRIVACY.md is the same text for the store listings,
 * so change both together, with a new date.
 */
export const PRIVACY_POLICY_URL = 'https://github.com/YashDubeyOfficial/Flipyear/blob/main/PRIVACY.md';
const CONTACT_EMAIL = 'yashdubey.ai@gmail.com';
const EXPO_PRIVACY_URL = 'https://expo.dev/privacy-explained';

export const PRIVACY_UPDATED = '27 December 2026';

export const PRIVACY_INTRO =
  'Flipsy turns the photos on your phone into year flipbooks and helps you clean up the ones you don’t want. This policy explains what the app does with your data.';

type Section = {
  title: string;
  /** Lead paragraph, then bullet points, then a closing paragraph. */
  body?: string;
  points?: string[];
  after?: string;
  link?: { label: string; url: string };
};

export const PRIVACY_SECTIONS: Section[] = [
  {
    title: 'Your photos and videos',
    points: [
      'With your permission, the app reads your photos and videos, and details such as date, size and type, to build the flipbooks and suggest items to clean up.',
      'To make albums, the app looks for similar photos, copies, subjects such as “dog” or “beach”, and faces that appear in several photos. It also reads the location saved in a photo, if there is one, to group trips. It doesn’t find out who a person is, and it doesn’t ask for your phone’s current location.',
      'This all happens on your phone. Your photos and videos are not uploaded, and we never see them.',
      'The app deletes only items you choose, and your phone asks you to confirm first where the system supports it. Deleted items stay in Recently Deleted on iPhone, and in the phone’s bin on Android 11 or later, for about 30 days. On older Android versions they are removed for good.',
      'So that you can see what you deleted, the app on iPhone keeps a small picture of each item you delete with it, for up to 30 days. These pictures stay on your phone, are left out of backups, and you can clear them in the bin at any time. The bin, and the whole app if you choose so in Settings, opens with Face ID, Touch ID, a fingerprint or your passcode. Your phone does that check, and the app never receives your face or fingerprint.',
      'If you share a picture from the app, it goes to the app or person you pick.',
    ],
  },
  {
    title: 'What leaves your phone',
    body: 'The app checks for updates through Expo (650 Industries, Inc.), which works as our service provider. The check sends:',
    points: [
      'a random ID for this installation of the app',
      'the app version, platform and update details',
      'your IP address, as with any internet request',
      'the error text or failed update ID, if the app or an update failed to start',
    ],
    after:
      'If you choose to download sentence search, the search model comes from Hugging Face (Hugging Face, Inc.), which sees your IP address, as with any download. Your photos and what you search for stay on your phone. On Android, the app uses Google ML Kit to recognise subjects and faces. It works on your phone and your photos aren’t sent, but ML Kit sends Google device and app information, and how well its features perform (developers.google.com/ml-kit/android-data-disclosure). We use the update check to deliver updates and find failures. It isn’t linked to your identity and isn’t used for advertising or tracking. The app has no account, no ads and no analytics of its own, and we don’t sell data.',
    link: { label: 'Expo’s privacy information', url: EXPO_PRIVACY_URL },
  },
  {
    title: 'How long data is kept',
    body: 'Settings and what the app worked out about your photos, including face data, stay on your phone until you delete the app. Turning off sentence search in Settings removes its model and data. Expo keeps update records under its own retention rules.',
  },
  {
    title: 'Your choices',
    points: [
      'Change or remove photo access at any time in your phone’s settings.',
      'Delete the app to remove everything it stored on your phone.',
      'Contact us to ask about update records or have them deleted.',
    ],
  },
  { title: 'Children', body: 'The app isn’t directed at children under 13.' },
  { title: 'Changes', body: 'If this policy changes, the new version appears on this page with a new date.' },
  {
    title: 'Contact',
    body: 'Questions or requests about your data:',
    link: { label: CONTACT_EMAIL, url: `mailto:${CONTACT_EMAIL}` },
  },
];
