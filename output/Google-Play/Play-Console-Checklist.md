# LOKTORÉ Pro · Google Play submission
**Draft for review.** English-US.txt and French-FR.txt assume a non-regulated, professional workflow app. Confirm that classification before using either description. For regulated software, replace the disclaimer with the applicable approved disclosures and provide regulatory evidence. No production credentials or patient records belong in these files.

## 1 · Before the first upload
- Use the verified organization account for LOKTORE SARL. Confirm organization verification, D-U-N-S details where required, contact verification and any Android developer verification prompts.
- Search All apps for com.loktore.doctor.app. Reuse the record and registered upload key if it exists. Check App integrity and all release tracks for the highest used version code. If new, choose Create app, English (US), App, Free if approved, and accept applicable declarations. Verify free pricing before publication.
- The local Android release manifest reports min SDK 24, target 36, version 1.0.0, code 5. Expo config says 1.1. Choose the intended public version and align native and Expo values. Use a fresh higher code for updates.
- **Do not upload the current app-release.aab.** Its signer is Android Debug. Replace debug signing in the release pipeline, sign the new bundle with the correct upload key, and verify its certificate against Play App Signing. Keep credentials out of source control.
- Run npm run release:production using real release settings. Resolve mock references, verify live sign-in and production HTTPS endpoints, and replace draft EN/FR provider notices. Review build-time credentials and remove secrets from public configuration. Do not submit a demo-only build.
- Inspect the final AAB permissions. Existing merged release manifest includes READ_MEDIA_IMAGES for API 33, legacy storage, CAMERA and SYSTEM_ALERT_WINDOW. Remove unnecessary permissions. For occasional image selection use the system picker. Check notification privacy and sign-out. Verify native 16 KB page size compatibility in App Bundle Explorer and on a compatible device.

## 2 · Store presence
- Main store listing → copy only field values from the two text files. English (US) default, French (France) translation. No dedicated keyword or subtitle field. Use the actual approved brand name.
- Store settings → App, Medical, choose only accurate available tags. Public support email contact@loktore.com, website https://www.loktore.com/ and optional phone +226 71 00 65 56. Confirm the team monitors these channels.
- Graphics per localization → 512 × 512 PNG icon, 1024 × 500 feature graphic (JPEG or opaque PNG), at least two actual Android screenshots. Recommended six portrait 1080 × 1920 phone captures with synthetic records. Add 7-inch and 10-inch tablet views for supported layouts. Use Android UI. The prior iPhone/iPad files are reference only. Optional YouTube preview.
- Screenshot sequence → daily agenda, appointments, weekly schedule, prescriptions, centers, permissions. Avoid personal data, credentials, unsupported claims and store badges.

## 3 · Policy and programs → App content
- Privacy policy → https://www.loktore.com/politique-de-protection-des-donnees-personnelles is a candidate. Obtain provider-specific approval including clinical data, third parties, retention, security, deletion and contacts. Make it accessible inside the app and publicly on the web.
- Account deletion → verify https://www.loktore.com/demande-de-suppression supports doctor accounts and clearly explains retained records and timeframes. Confirm an accessible in-app deletion initiation path as well. A working web page alone is insufficient.
- App access → restricted. Provide English instructions, reusable approved demo credentials in the Console, synthetic appointments including completed visits and a sample prescription, center permissions, and a reviewer path without personal OTP, location restrictions or manual approval. Try it on a clean device.
- Ads → No if neither app nor SDK displays ads. Advertising ID → verify final manifest and SDK behavior. Target audience → 18+ if the approved audience is adult professionals only. Content rating → complete IARC questionnaire accurately with a monitored email. Do not copy the Apple rating.
- Health apps → Healthcare Services and Management and Medication and Treatment Management for scheduling and prescriptions. Assess medical device status separately. Select additional categories only for functionality actually shipped. Verify declarations about clinical decision support, research and regulated features.
- Data safety → review name, email, phone, user IDs, other personal info (profession), health info, free-form notes, device identifiers for push, and SDK diagnostics. Check actual storage of searches, IPs, financial fields, photos and logs. Assess collection, sharing, ephemeral processing, required vs optional, purposes, encryption in transit and deletion. Google and Apple definitions differ. Include SDK behavior even when an SDK is optional. Verify center-to-center and provider-to-patient data flows.
- Review every remaining Console task, including financial features, government status, news, permission forms and any regional requirements. Choose no financial services only after checking the actual payment flows. Do not infer financial services from displaying appointment fees alone.

## 4 · Test and publish
- Start with Internal testing. Upload a correctly signed AAB, add tester emails or a Google Group, and test the opt-in link. Complete all listing and policy tasks before production. Review pre-launch reports and device compatibility. Check that account registration, approval, login, center selection, booking, notes, prescriptions, deletion, offline errors and both languages work with the actual release service.
- Production → Countries/regions → select only supported countries. Keep mainland China excluded if present. Verify country settings on relevant test tracks too.
- Create the production release or promote a tested build. Check version, localized release notes, signing and warnings. Review Publishing overview. Use managed publishing if available and appropriate. Submit only after sign-off.

### Draft reviewer instructions
Sign in with the approved professional account supplied in App access. No new registration is needed. Select the demo center containing appointments. Open Appointment to filter visits, Schedule to view weekly hours, and Prescriptions to review a completed visit. Under More, review center settings and language options. Use only the provided synthetic records.

### Draft release notes for the first public release
<en-US>
Manage visits and weekly hours, switch between clinics and review prescriptions for completed appointments.
</en-US>
<fr-FR>
Gérez vos rendez-vous et vos horaires, changez de centre et consultez les ordonnances des consultations terminées.
</fr-FR>

### Official references
- [Organization account](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en)
- [App setup](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en)
- [Graphics](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en)
- [Health declaration](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en)
- [Medical content](https://support.google.com/googleplay/android-developer/answer/16679511?hl=en)
- [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)
- [Deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)
- [App access](https://support.google.com/googleplay/android-developer/answer/15748846?hl=en)
- [Signing](https://developer.android.com/studio/publish/app-signing)
- [Target SDK](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en)
