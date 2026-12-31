# VanGoo driver dashboard update

This update adds the driver role screen and its server-side routes to the existing React, Express and MongoDB project. It does not replace the welcome, login, student or admin screens.

## Apply the update

1. Stop the client and server terminals with `Ctrl+C`.
2. Extract `vangoo-driver-dashboard.zip` into the existing `VanGoo` project folder and allow it to replace files.
3. Start the server in one PowerShell window:
   ```powershell
   cd "$HOME\VanGoo\server"
   npm run dev
   ```
4. Start the client in another PowerShell window:
   ```powershell
   cd "$HOME\VanGoo\client"
   npm run dev
   ```
5. Open `http://localhost:5173`, choose Driver, and log in with an existing driver account.

The archive does not contain `.env`; the existing server environment file is left untouched. No new npm packages are required.

## Included

- Driver dashboard showing only trips assigned to the signed-in driver, for today and tomorrow.
- Students appear in the admin-defined pickup order, with the trip-specific pickup and drop-off address, area/university, landmark where applicable, and contact number.
- Pickup/drop-off status controls, with server-side same-day and 30-minute correction checks and status history.
- Driver profile details and a protected profile-photo upload (JPG, PNG or WebP, maximum 1 MB).
- Driver message inbox, unread count and navigation dot. The message API is restricted to students on the driver's assigned trips.
- English and Urdu labels, responsive layout, light/dark theme compatibility, and reduced-motion-aware animation.
- Online/offline indicator and stale-data warnings.

## Important remaining work

- The student-side driver-chat screen is not included in this driver-only update. The driver inbox and API are ready, but incoming student messages cannot be initiated through the student UI until that screen is added.
- Secure offline persistence of the driver list is not included yet. Data already loaded stays visible while the current page remains open, but a reload while offline will not restore the list. Status changes are disabled while offline.
- The existing admin screen does not yet show or override pickup-record history.
- Test the driver flow against the running MongoDB database. The code was syntax-checked on the server side; a full Vite production build could not be run in this environment because npm dependency installation timed out.

## Suggested test order

1. Log in as a driver who has at least one assigned trip.
2. Confirm the trip, vehicle, time, student order, addresses and phone numbers.
3. On the trip date, update a pickup status and refresh the page to confirm it remains saved.
4. Try an `Issue reported` status with and without a note.
5. Upload a small profile photo, refresh, and confirm it remains visible.
6. Confirm a driver cannot open another driver's trip by changing an API ID.
7. Test Urdu, dark mode, and a narrow phone width.
