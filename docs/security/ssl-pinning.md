# TLS certificate pinning

**Status — pending.** No doctor app pin set is deployed. The patient app's native setup does not establish the doctor app's trust policy. Keep normal platform TLS validation enabled.

## Obtain candidate pins

Request a verified public PEM chain and a separate backup certificate from the backend owner. Confirm which production and staging hosts and issuers they cover. Do not use private keys or a sibling app's production settings.

```sh
node --experimental-strip-types scripts/extract-ssl-pins.ts /path/to/public-chain.pem
```

The offline tool prints each public key's SHA-256 SPKI digest in input order. It does not authenticate a chain, infer issuer roles, fetch certificates or change app configuration. Confirm certificate identities, acceptable rotation windows and backup coverage independently before selecting pins.

## Rollout and rotation

1. Review the need for pinning with the backend team and document the host list, rotation owner, expiry and recovery process.
2. For approved hosts use an Expo-compatible config plugin and review the generated Android network security configuration and iOS trust configuration. Keep native startup and deep links working.
3. On both platforms test staging release builds with valid, backup and deliberately mismatched test pins. Verify normal connectivity and rejection of an invalid configuration. Confirm unrelated hosts still work.
4. Ship overlapping old and replacement pins before a CA change. Confirm adoption before switching the backend. Track renewal dates and remove obsolete pins in a later release.
