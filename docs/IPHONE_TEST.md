# Test on your iPhone

Plug in the iPhone, unlock it, and tap **Trust** if it asks. Developer Mode must be on
(Settings > Privacy & Security > Developer Mode). The iPhone needs iOS 17 or newer.

## Install

Run these in the project folder, one after the other:

```bash
npx expo prebuild --clean -p ios
```

```bash
npx expo run:ios --device --configuration Release
```

1. The first command makes the `ios` folder again, because the app has new native parts. Nothing in `src` changes.
2. The second one asks which phone to use. Pick your iPhone. The first build takes a while.
3. If iOS says "Untrusted Developer": Settings > General > VPN & Device Management > your Apple ID > Trust.

With a free Apple account the app stops opening after 7 days. Run the second command again to renew it.

## Check

Open **Albums** and wait until it finishes sorting. Keep the app open the first time.

| What | How | Good when |
| --- | --- | --- |
| Subjects | Albums > Topics, scroll to Subjects | Rows such as Food, Animals or Beach show the right photos. This is the one part the simulator can't test. |
| People | Albums > Topics > People | Each circle is one person. A face needs three photos or more. |
| Word search | Search "food", then "december 2025" | The right photos come up. |
| Sentence search | Tap the search field, tap **Download** (about 162 MB, use Wi-Fi), then search "dog on a beach at sunset" | Good matches come first. Something you have no photo of says "Nothing found". |
| Trips | Albums > Topics > Trips | Real trips away from home, with the right dates. |

Deleted photos go to **Recently Deleted** in Photos for 30 days, so you can get them back.
