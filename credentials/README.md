# Credentials

Your real keys go in this folder on your Mac. Git ignores everything here except this
file and `credentials.env.example`.

| File | What it is |
| --- | --- |
| `credentials.env` | Your copy of `credentials.env.example`, filled in |
| `AuthKey.p8` | App Store Connect API key |
| `release.keystore` | Android upload key |
| `play-service-account.json` | Google Play API key |

GitHub Actions doesn't read this folder. It uses repository secrets.
Steps for both: [docs/RELEASE.md](../docs/RELEASE.md)
