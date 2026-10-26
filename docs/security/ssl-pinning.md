# TLS certificate pinning

> **Status: SCAFFOLDED, NOT ENABLED.**
> The configuration files and the extraction script are in place. The actual pin
> values must be taken from the production backend's certificate chain, and the
> iOS side needs the TrustKit pod. Steps 1–4 below are what remains.

## Why pin at all

Standard TLS trusts every CA in the device trust store — around 150 of them, any
one of which can issue a valid certificate for `api.loktore.com`. It also trusts
CAs the *user* installed, which is how a corporate MITM proxy (or malware) reads
traffic on a device it controls.

Pinning narrows that to the specific certificate chain we actually use. For an
app moving patient records, that is the difference between "encrypted" and
"encrypted to us".

## Why the leaf is never pinned

**Pin the intermediate and the root. Never the leaf.**

The leaf certificate rotates roughly every 90 days on ACM and Let's Encrypt. An
app that pins the leaf stops being able to reach the backend the moment it
renews — for every installed copy, simultaneously, with no remedy except a store
release that users then have to install. Apps have been bricked this way.

The intermediate and the root are stable for years. The security benefit is
nearly identical and the operational risk is one you can actually manage.

**Always ship a backup pin** (the next CA's intermediate) alongside the live
one, so a CA migration does not need an emergency release.

## Extracting the pins

```sh
./scripts/extract-ssl-pins.sh api.loktore.com
```

It prints one `pin-sha256` per certificate in the chain, labelled. Take the
**INTERMEDIATE** and the **ROOT**.

The hash is over the SubjectPublicKeyInfo, not the certificate — so a renewal
that reuses the same key does not invalidate the pin.

## Remaining steps

### 1. Android

Fill in and uncomment the `<domain-config>` block in
`android/app/src/main/res/xml/network_security_config.xml`:

```xml
<domain-config cleartextTrafficPermitted="false">
    <domain includeSubdomains="true">api.loktore.com</domain>
    <pin-set expiration="2027-08-05">
        <pin digest="SHA-256">INTERMEDIATE_PIN</pin>
        <pin digest="SHA-256">ROOT_PIN</pin>
    </pin-set>
</domain-config>
```

The manifest already points at this file, and `cleartextTrafficPermitted="false"`
is already active — plain HTTP is blocked today.

**Keep `expiration`.** After that date the pins stop being enforced rather than
bricking the app. Set it about a year out and move it forward each release.
Removing it is how a pinning mistake becomes permanent.

The `<debug-overrides>` block additionally trusts user-installed CAs so
Charles/Proxyman work in development. It is ignored in release builds.

### 2. iOS

Add TrustKit to `ios/Podfile`:

```ruby
pod 'TrustKit'
```

Then `bundle exec pod install`, and configure it in `AppDelegate.swift` —
before `factory.startReactNative`:

```swift
import TrustKit

let trustKitConfig: [String: Any] = [
  kTSKSwizzleNetworkDelegates: true,
  kTSKPinnedDomains: [
    "api.loktore.com": [
      kTSKIncludeSubdomains: true,
      kTSKEnforcePinning: true,
      kTSKPublicKeyHashes: [
        "INTERMEDIATE_PIN",
        "ROOT_PIN",
      ],
      // Set a date and move it forward each release, matching Android.
      kTSKExpirationDate: "2027-08-05",
    ],
  ],
]
TrustKit.initSharedInstance(withConfiguration: trustKitConfig)
```

### 3. Verify on both platforms

Against **staging**, before touching production:

1. Normal traffic still works.
2. With Charles/Proxyman MITM enabled, a **release** build fails to connect
   (a debug Android build will still work — that is the `debug-overrides` block
   doing its job, not a pinning failure).
3. A deliberately wrong pin fails closed.

Skipping step 3 means you have not actually tested that pinning is on.

### 4. Document the rotation date

Put the `expiration` date in the team calendar with a reminder a month before.

## Rotating pins when the backend changes CA

The order matters — get it wrong and users are locked out.

1. Re-run `extract-ssl-pins.sh` against the **new** chain.
2. Ship an app update containing **both** the old and the new pins.
3. Wait for adoption (check store analytics — realistically weeks, not days).
4. **Only then** switch the server to the new CA.
5. Drop the old pin in a later release.

Never do 4 before 3.

## If pinning breaks in production

The symptom is universal connection failure, and it is not recoverable remotely.

- Both platforms have an expiration date, so the pins lapse rather than
  permanently bricking the app — that is the safety valve.
- Otherwise: ship a build with pinning disabled, expedite review (Apple grants
  expedited review for this class of outage), and communicate through channels
  outside the app.
