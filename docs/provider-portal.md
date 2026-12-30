# Doctor portal API map

The [centre-provider Swagger](https://gateway.dev2.loktore.com/loktore-centerprovider/api-docs/) defines 13 operations under the singular provider route. The table uses paths relative to `/loktore-centerprovider/api/v1/provider`. Centre administration under `/providers` is outside this self-service flow.

| Method | Path | Mobile use |
| --- | --- | --- |
| GET | `/me` | Profile, drawer identity and centre associations |
| GET | `/me/centers` | Dashboard counters and active centre selector |
| GET | `/associations/{associationId}/settings` | Centre permissions and booking preferences |
| PATCH | `/associations/{associationId}/settings` | Save changed settings |
| GET | `/centers/{centerId}/appointments` | Daily agenda, status filters, recent patients and completed visits |
| POST | `/centers/{centerId}/appointments` | Book after review and show the returned approval state |
| GET | `/centers/{centerId}/appointments/{id}` | Visit details and history |
| PATCH | `/centers/{centerId}/appointments/{id}` | Confirm, cancel, reschedule, complete, mark no-show or change notes and payment timing |
| GET | `/centers/{centerId}/booking-services` | Service, duration, price and consultation mode |
| GET | `/centers/{centerId}/booking-slots` | Free and overbooking slots for the selected service and day |
| GET | `/centers/{centerId}/appointments/{id}/prescription` | Read the prescription for a completed visit |
| POST | `/centers/{centerId}/appointments/{id}/prescription` | Create after permission check and review |
| PATCH | `/centers/{centerId}/appointments/{id}/prescription` | Save reviewed changes to an existing prescription |

## Provider registration

After the introduction, providers select their country of practice and profession and enter their names. The account screen collects email, phone and password. Only this last screen submits to `POST /loktore-identity/api/v1/provider-registration-requests`.

**Open release issue** — The English and French notices in the registration translations are drafts. Replace them with approved provider documents before release. The app checks review and acceptance locally. The current request has no consent or document version fields.

A pending application and verification email dispatch are separate outcomes. Only `emailVerificationSent: true` confirms dispatch. A false or absent flag does not warrant resubmitting the application. Verify with an authorized test mailbox that the Keycloak link works and that sign-in requires both verification and approval.

## Live verification

Use `EXPO_PUBLIC_AUTH_MODE=live` and `EXPO_PUBLIC_API_BASE_URL=https://v3.dev2.loktore.com`. The app sends the provider bearer token and `x-account-id` from the same login session on singular provider routes. For older token-only sessions, Identity supplies the ID through `GET /accounts/me`. The gateway must validate the bearer token and derive or verify the forwarded account ID before granting access. A successful identity login alone does not verify that forwarding works. Check both profile and centre reads before testing changes with an approved test centre.

The active centre defaults to the first available centre and resets on sign-out. On the dashboard, tap the active centre card and choose a centre to switch without leaving the screen. Appointments, prescriptions, schedules and centre settings share the selection. A single centre appears without a switch action. The top counters apply to the active centre, and My Centers retains the combined totals.

Centre administrators search the directory with `GET /centers/{centerId}/patients`, which the API restricts to the centre's owner. Other doctors pick from their prior visits or enter a centre-supplied patient ID. The prescription list uses completed visits because the portal exposes prescriptions individually.

### Date of birth in the booking list

The centre directory supplies `dateOfBirth`. For doctors using prior visits, the booking list needs an optional `patientDateOfBirth` calendar date (`YYYY-MM-DD`) on each item of `GET /provider/centers/{centerId}/appointments`. The development API currently omits this field from both list and detail responses. The server should return it only for patients whose demographics the signed-in doctor may view at this centre. The booking card shows only the patient name when the birth date is missing or invalid. It excludes dependent visits and never looks up a birth date by name.

### Dashboard search

The dashboard searches the active centre only. A doctor can search appointment references, patient names and IDs from their own visits. The provider API accepts patient ID and date filters. Name and reference matching runs on loaded pages of 50 visits. Use **Search more appointments** to check further pages. Tap a patient to list their visits or tap an appointment to open it. Focus the empty search field and select **Upcoming appointments** to browse future visits.

Centre administrators also get directory results for names and phone numbers, subject to the server’s access checks. An exact patient UUID uses the centre’s patient lookup. Searching does not navigate to mock patient records in live mode. Changing centres clears the query.

Run `npm run check` for the automated suite. The provider and appointment tests use synthetic data and simulated viewport sizes.

## Providers group

Open **More → Invitations** in live mode. These 13 additional operations are relative to `/loktore-centerprovider/api/v1/providers`. The screen reads the signed-in account ID and roles from Identity `GET /accounts/me`. The `accountId` query or body field in this group is separate from the gateway header on the singular routes.

| Method | Path | Mobile use |
| --- | --- | --- |
| GET | `/lookup` | Check email or phone before inviting |
| GET | `/invitations` | Page through invitations for the account |
| POST | `/invitations` | Invite a new or existing provider from a centre |
| GET | `/invitations/{id}` | Open a record and view history |
| PATCH | `/invitations/{id}/accept` | Accept a pending request |
| PATCH | `/invitations/{id}/decline` | Decline a pending request |
| PATCH | `/invitations/{id}/cancel` | Cancel a sent request |
| PATCH | `/invitations/{id}/remind` | Remind the recipient |
| GET | `/associations` | Page through the centre team |
| GET | `/associations/{id}` | View provider details |
| PATCH | `/associations/{id}/status` | Suspend, reactivate or remove |
| PATCH | `/associations/{id}/sites` | Replace assignments with the reviewed site list |
| PATCH | `/associations/{id}/visibility` | Update public visibility and calendar delegation |

Doctor sign-in still requires the healthcare professional role. The app exposes centre tools to accounts that also have the centre administrator role. The API must enforce permissions. The site picker checks the centre against `GET /loktore-centerprovider/api/v1/sites`. If existing site IDs are absent from the association response, the picker starts empty and requires explicit selection.

Swagger describes the invitation list as a centre list. A provider can also open a specific invitation by ID if the server permits access. No invitation token is required by these documented endpoints. A provider-to-centre creation form would need a documented way to select the target centre. The current creation schema has no centre ID.

## Schedule tab

In live mode the Schedule tab manages the doctor's own association in the active centre. A centre administrator gets the same tools, plus the permission matrix, in **Invitations → Associations → View details**. Paths are relative to `/loktore-centerprovider/api/v1/providers/associations/{id}`.

| Method | Path | Mobile use |
| --- | --- | --- |
| GET, POST | `/availability` | List and add weekly hours |
| PATCH, DELETE | `/availability/{periodId}` | Send changed fields, or delete after confirmation |
| GET, POST | `/absences` | List and add absences |
| PATCH, DELETE | `/absences/{absId}` | Edit, or delete after confirmation |
| GET | `/services/catalogue` | Services the centre offers |
| GET, POST | `/services` | Services the doctor performs, and assignment |
| DELETE | `/services/{serviceId}` | Remove an assignment |
| GET, PATCH | `/rights` | Permission matrix, including the front desk |

Editing follows `canEditCalendar` and `canConfigureServices`. New entries apply to the whole centre (`siteId: null`).

## Differences from the published Swagger

- `modes` is sent when creating weekly hours, and when changing their consultation types. The request schema omits it, but the endpoint documents `MODE_NOT_ALLOWED` and the web portal sends it.
- Responses on dev2 differ from the documented schemas. The app accepts both forms:

| Route | Documented | Seen on dev2, 2026-12-25 |
| --- | --- | --- |
| `/provider/me` | `{ provider, associations: [{ id }] }` | One flat record, `associations: [{ associationId }]` |
| `/provider/me/centers` | Array | `{ items }` |
| `/provider/associations/{id}/settings` | `{ rights }` | `{ settings: [...] }`, one record per site |
| `/provider/centers/{id}/appointments/{id}` | `{ appointment, history }` | One flat record with `history` |
| Date fields | `YYYY-MM-DD` | Full timestamps |
| `/providers/associations/{id}/rights` | `{ rights }` | The record itself |

- `GET /providers/invitations` answers 404 for a doctor who does not own a centre. The app shows an empty list.

## Session

Sign-in stores the access and refresh tokens in SecureStore. A 401 triggers one shared `POST /auth/refresh`, then each failed request is replayed once. A rejected refresh token signs the user out. A network or server failure does not. Sign-out clears the device first, then calls `POST /auth/logout` with the refresh token.

## Contract tests

`src/test-utils/providerContract.json` holds the request side of 49 Swagger operations. `src/test-utils/contractGateway.ts` rejects any request that departs from it. `__tests__/providerJourney.test.tsx` and `__tests__/providerSchedule.test.tsx` drive the real routes against it. Refresh the JSON when the Swagger changes.
