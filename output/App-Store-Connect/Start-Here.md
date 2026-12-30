# LOKTORÉ Pro · App Store Connect
Prepared 27 December 2026 for the doctor app. No submission has been made.

**Start with the bundle ID.** In App Store Connect → Apps, check your team's existing apps for `com.loktore.doctor.app`. The project reuses the earlier doctor app identity. If found, open that record and create or edit its iOS version. Do not create a second record or overwrite the patient app. If the record is on another team, resolve ownership first.

## 1. Create a new record only if needed

| Field | Entry |
|---|---|
| Platforms | iOS. The same record covers iPhone and iPad. |
| Name | LOKTORÉ Pro: Doctor Agenda |
| Primary language | English (U.S.) to follow the reference. Add French (France) before launch. For a French-first rollout, select French and its localized name at creation. |
| Bundle ID | com.loktore.doctor.app — select the matching explicit identifier under the correct team. |
| SKU | LOKTORE-PRO-IOS-001 — suggested for a new record only. Confirm uniqueness before saving. |
| User access | Limit access to the responsible App Store Connect team if appropriate. This controls staff access, not doctor sign-in. |
| Developer and seller | The patient listing shows LOKTORE SARL. Confirm the authorized organization for this app. The actual seller and Apple ID come from Apple. |
| Primary category | Medical |
| Secondary category | Optional. Leave blank unless Productivity accurately describes the released app. |
| Made for Kids | No. The product is for healthcare professionals. |
| License | Standard Apple EULA unless the organization requires a custom license. Provider terms and privacy notices need separate approval. |
| Content rights | Confirm rights to brand assets, illustrations, third-party content and displayed data. Answer based on the shipped app. |
| Copyright | If the rights were obtained in 2026 by this entity, enter 2026 Loktoré SARL. Confirm original year and owner for an existing app. Apple adds ©. |

## 2. Fill each language separately

Use English-US.txt and French-FR.txt. Copy only the value below each heading. Save each localization separately. The reference uses a short introduction and feature sections. Its private keywords, SKU, review notes and internal questionnaire answers are not public. The proposed copy reflects doctor workflows.

| Field | English US | French FR | Apple limit |
|---|---:|---:|---:|
| Name | 26 | 28 | 30 characters |
| Subtitle | 28 | 26 | 30 characters |
| Promotional text | 118 | 129 | 170 characters |
| Keywords | 96 | 97 | 100 UTF-8 bytes |
| Description | 1394 | 1736 | 4000 characters |

**What’s New** is absent for the first version. For an update, use only changes confirmed against the last published version. If these features are genuinely new, suggested copy follows.

- EN — You can now switch clinics from Home, review requests by status and update weekly hours and absences from Schedule.
- FR — Vous pouvez désormais changer de centre depuis l’accueil, filtrer les demandes par statut et modifier vos horaires et vos absences dans l’agenda.

## 3. URLs and contact details

- Support URL — https://www.loktore.com/contact — public contact form and company details. Confirm the team handles Pro requests in both languages.
- Marketing URL — https://www.loktore.com/ — optional. Use a dedicated professional product page if available. Avoid the patient listing’s development host.
- Privacy Policy URL — https://www.loktore.com/politique-de-protection-des-donnees-personnelles — patient reference only. Obtain approval for Pro or publish a specific policy covering professional and patient data, recipients, retention, deletion, consent and contact methods. Link it inside the app.
- Privacy Choices URL — optional. https://www.loktore.com/demande-de-suppression is a candidate only after confirming it handles doctor accounts and the actual retention workflow. Test with a disposable account.
- Additional privacy information — https://www.loktore.com/confidentialite
- Public company contact — contact@loktore.com · +226 71 00 65 56. Confirm ownership and monitoring. Use a specific reachable person for Apple Review.
- The public pages were reachable during preparation. No forms were submitted. The page at /politique-utilisation displayed a privacy notice, so do not assume it contains provider terms.

## 4. Version, media and build

| Field | Entry |
|---|---|
| Version / build | Current source values 1.1 / 1. Check existing App Store and TestFlight history first. Use a valid new version and unused build number where needed. Select the processed distribution build. |
| Installed display name | Loktore Pro |
| Minimum OS | iOS / iPadOS 16.4 in the native project. Confirm against the uploaded build. |
| Orientation | Portrait |
| App icon | Supplied by the build. Check the 1024 × 1024 primary icon in the archive. |
| Screenshots | Open the graphics ZIP. Under en and fr, upload 01–06 from iPhone (1320 × 2868) and iPad (2064 × 2752) to their matching display slots. |
| Order | Dashboard → appointments → schedule → prescriptions → centers → settings. Check all screenshots against the release build. The portrait is illustrative and the records are synthetic. |
| App preview video | Optional. Leave blank if none is prepared. |
| App Clip, iMessage, Game Center, routing coverage, in-app events, custom product pages | Leave unused unless supported and relevant. |
| Size, compatibility, languages, ratings and reviews | Apple derives these from the build, declarations and user activity. Verify the processed build lists the intended languages. |

## 5. Pricing and distribution

- Suggested price — Free download, matching the reference. Confirm the commercial model. If clinics pay for access elsewhere, clearly explain who pays and what users unlock in Review Notes.
- Distribution — Public if eligible professionals can apply independently. If the app is restricted to named client organizations, evaluate private distribution before saving.
- Availability — select only countries with authorized onboarding, working services and support. Burkina Faso is the configured default market. A US storefront reference does not establish US service availability.
- In-app purchases and subscriptions — none proposed. Confirm how paid digital features, if any, are obtained.
- Release — manual after approval. No pre-order recommended. For updates, consider phased release only if desired.
- Review Mac and Apple Vision availability separately. Enable only if the clinic workflows are supported and tested.
- Complete agreements and, where applicable, tax, banking and territory-specific declarations. Confirm EU trader status if distributing in the EU. Check local health app requirements and any regulatory declarations shown by Apple.

## 6. Age rating and accessibility

Complete Apple’s current questionnaire for the actual release. The patient app shows 9+ and Health or Wellness Topics. Apple calculates the doctor app rating independently.

- Review health and wellness topics, medical information and prescription-related content. Assess actual frequency. Distinguish managing clinician-authored prescriptions from giving automated treatment advice.
- Check messaging, user-generated content, web access, advertising, parental controls, age assurance and all sensitive content questions against the accessible features. A professional login alone does not verify age.
- Confirm any minimum age required by provider terms. Use an override if appropriate. Do not select Kids.
- Accessibility — test VoiceOver, larger text, contrast, dark appearance, reduced motion and other claims across core tasks on both devices. Declare only verified features. Add a public accessibility URL if available.

## 7. App Privacy worksheet

Review the production API, retained server logs, analytics, crash reporting and all SDKs with the privacy owner. These are candidates for investigation. For each collected type, select every applicable purpose, linkage and tracking answer. Do not copy the patient label.

| Apple data type to review | Evidence or question | Likely purpose if retained |
|---|---|---|
| Name, email, phone | Professional registration and sign-in. Usually linked to the account. | App functionality |
| User ID | Professional, account and center associations. | App functionality |
| Health, other user content, sensitive info if applicable | Visit history, notes, prescriptions and any patient identifiers. Distinguish patient records from the professional’s own data. Check which data is submitted, stored or only displayed. | App functionality |
| Device ID | Determine how push tokens and any installation identifiers are registered and retained. | App functionality |
| Photos or videos, other user content | Check whether release workflows actually upload documents or photos. A permission string alone is insufficient. | App functionality |
| Search history, product interaction | Check whether search terms or activity events are stored outside the device. | Confirm actual use |
| Crash data, performance data, other diagnostics | Check production Sentry settings, identifiers, logs, retention and SDK defaults. Exclude clinical content. | App functionality or analytics according to use |

Do not select “Data Not Collected” without a complete review. Verify tracking with every partner before selecting No. A country of practice is not proof of device location collection. Check financial information separately if payments are processed. Verify SDK privacy manifests and required-reason APIs in the archive.

## 8. App Review Information

- Sign-in required — Yes for the professional workspace.
- Username and password — enter a working, approved, non-expiring demo account in Apple’s secure fields. Do not put credentials in this package, public metadata or screenshots.
- Set up two synthetic centers for the account, a current agenda, pending and completed visits, a sample prescription, editable hours and the required permissions. Check English and French. Keep the backend available throughout review.
- If MFA is enabled, arrange a working reviewer flow with no dependency on an employee’s phone. Document the approved steps in Notes. Never share a real clinician account or patient data.
- Contact — enter first name, last name, international phone number and monitored email of the authorized review contact.
- Notes — use Review-Notes.txt only after verifying its steps and sample records. Add actual account deletion steps, access restrictions, payment model and any supporting regulatory context if applicable.
- Attachment — optional synthetic walkthrough or authorization evidence when necessary. Avoid production identifiers and clinical records.

## 9. Checks before submission

1. The local production check failed. Run npm run release:production in the real release environment after configuring production mode, live authentication and HTTPS API and image origins. Resolve the flagged mock backend references. A passing test suite does not establish production readiness.
2. Replace draft registration terms and privacy notices in both languages. Verify email confirmation, provider approval and the authorized consent flow.
3. Registration is present. An in-app account deletion entry could not be confirmed. Verify that users can initiate deletion inside the app and that the website handles provider accounts. Document any legally required retention.
4. The config sets usesNonExemptEncryption to false. The project also contains application-level AES processing. Complete Apple’s export assessment with the responsible owner and provide documentation if required.
5. Run a TestFlight smoke test with synthetic records on iPhone and iPad. Check sign-in, both languages, center permissions, search, booking, schedule, prescriptions, logout, privacy links and notification previews. Confirm the reviewed build matches the copy and screenshots.
6. Confirm listing name availability, distribution territories, rights owner, pricing, privacy answers, age rating, review account and signed build. Save the version, add it for review and submit only when authorized.

## Sources

- [Patient app](https://apps.apple.com/us/app/loktor%C3%A9-health-appointments/id6462439375)
- [Apple app information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/)
- [Apple version fields and limits](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/)
- [Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
- [Age rating](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/)
- [App privacy](https://developer.apple.com/app-store/app-privacy-details/)
- [Account deletion](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/)
- [Export compliance](https://developer.apple.com/help/app-store-connect/manage-app-information/overview-of-export-compliance/)
- [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Project evidence includes app.config.ts, ios/LoktorePro/Info.plist, the Xcode project, docs/provider-portal.md, docs/notifications/setup.md and the English and French translations.
