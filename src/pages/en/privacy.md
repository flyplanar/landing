---
layout: ../../layouts/Text.astro
locale: en
page: privacy
title: Privacy policy
description: What Planar keeps on your phone, what can leave it, and what the flyplanar.app website measures.
updated: 2026-12-30
---

## In brief

Planar does not create an account. The only server we operate is the relay for sharing with friends: the app contacts it only if you share your flights or follow a friend’s, and it cannot read those flights. By default, flights, GNSS tracks, settings, sensor readings and downloaded maps stay on your phone. When you connect a Planar instance, automatic backup turns on by default and flights and completed tracks are sent to the instance you chose. You can turn it off in Settings → Planar instance. Your live GNSS position stays on your phone.

The flyplanar.app website counts its visits, without cookies.

## Data stored on your phone

The app stores flights and airports you add, tracks and their summaries, settings, downloaded maps and, if enabled, raw sensor readings. Each track keeps its positions and, if the phone measures it, cabin pressure. Boarding passes are read locally from the camera, an image or Wallet; Planar does not upload their contents. Data stays until you delete it in the app. Your phone’s iCloud or Google backup may include it if system backup is enabled.

Airline logos are bundled with the app. They are displayed from local data and displaying them sends no data. Backed-up flights include their full local row, such as dates, airports, flight number, seat and available logbook fields. Completed tracks include their saved points, summary and battery samples. Simulated tracks and active tracking are excluded.

Location is used to display and record a track after you start tracking. Exported files leave the phone only when you choose a destination in the share sheet.

## Optional network requests

Configured providers and servers receive information needed for the requested feature. Like any network destination, they can see the connection’s IP address.

| Feature | Information sent |
|---|---|
| Usual-route lookup | Flight number to adsbdb |
| Flight status | Flight number, date and airports to the configured provider (AeroDataBox, FlightAware, AirLabs or your Planar instance); AeroDataBox and FlightAware keys use request headers, while AirLabs requires its key in the URL |
| METAR and TAF | Airport codes to AviationWeather.gov |
| ADS-B position of the tracked or incoming aircraft | Registration or an exact ICAO callsign to adsb.lol. If a recent status report has neither identifier, possible callsigns are built from the airline code and flight number; adsbdb receives only the airline code, and only when an IATA code must be resolved to ICAO. A FlightAware status disables this lookup. Planar compares the phone’s position with the ADS-B position on the device. ADS-B positions may be missing or stale; they are kept only in app memory, never written to storage, and reused for up to 90 seconds. |
| Aircraft photos (off by default) | Aircraft registration of the flights you open, to Planespotters.net; the image is loaded directly from its servers and is not stored on the phone. Controlled in Settings → Display. |
| Airport diagrams | Airport coordinates to the configured Overpass server, when you prepare a flight or zoom in on an airport |
| Detailed map, online | Map index when the flights, friends or logbook map opens, then coordinates of the areas you zoom in on, to OpenFreeMap; never your GNSS position |
| Maps and terrain | Requests to the configured data source; terrain tile coordinates selected from the saved route appear in URLs, but the current GNSS position is not sent |
| Push monitoring | Expo token and flight details to your configured Planar instance, then Expo Push to deliver notifications. Automatic for each flight you add and for those of the next 7 days once an instance is connected and notifications are allowed, even without automatic backup; to stop it, turn off Planar’s notifications or disconnect the instance |
| Sharing with friends | Flights encrypted on the phone, random tokens and the random identifier of the share, to the relay named in the link (`relay.flyplanar.app`, unless you choose another) |
| Status of a friend’s flight | Number, date and airports of that flight to your own status provider or instance. The instance keeps the answer for 7 days, then in its daily copies until they are replaced (3 days by default). It counts each account’s requests per day, without recording for which flight, and does not add the flight to yours |
| Planar backup | Full flight rows and completed tracks, with their points, summary and battery samples, to the Planar instance you chose |

Flight numbers, dates and airports, and aircraft registrations, can reveal travel context and may be personal when linked to someone. The flight-status APIs used by the app require these values in GET URLs; Planar does not send a name, email address or current GNSS position in those requests. When remote monitoring is enabled, Expo Notifications also sends the device ID, application ID, project ID and native push token needed to register for notifications.

These third-party services process requests under their own terms and retention policies. Planar does not control any network logs they may keep.

Built-in providers use HTTPS connections. So does your Planar instance, unless you accept, after a warning, to reach it over HTTP or with a certificate your phone does not recognise. Over HTTP, what you exchange with it is not encrypted by the app. If you replace the map-data source with a custom URL, check the security of the service you choose. Provider keys, your instance access token and its URL are stored in the operating system’s secure storage through Expo SecureStore: the iOS Keychain or Android storage encrypted by Android Keystore. They are sent only to the configured service when the related feature needs them. On iOS, Keychain entries may survive uninstall and reinstall with the same app identifier; clear them in Settings → Flight status and Settings → Planar instance.

## Sharing with friends

Sharing is optional and starts only when you create a link or tap “Follow”.

**What your friend receives:** your past and upcoming flights with their date, number, airports and, if saved, departure time and duration. You can keep a flight private. Your seat, booking, position, tracks and any status received from a provider are not shared. The name you give a friend stays on your phone.

**What the relay keeps:** encrypted packets, the random identifier of the share, SHA-256 hashes of the tokens and of the invitation, the link’s expiry date until it is used, the day your friend joined, the day each of you last came and how many times the packets were updated. The key is in the link you send, in a part that browsers do not transmit: neither the relay nor its hosting can read your flights. It knows neither your name nor your email address.

**IP address:** the relay uses it in memory, as a keyed hash, to limit abuse. It does not store it or write it to any log. The relay is behind Cloudflare, our processor, which sees the IP address, the time, the size of exchanges and the tokens, and may process this data outside the European Union under its [data protection commitments](https://www.cloudflare.com/cloudflare-customer-dpa/).

**How long:** an unused link expires after 7 days. When either of you stops, the packets are erased as soon as the relay is told (at once, or when the phone is back online); a share that one of the two phones has not come back to for a year ends too. In every case, the identifier, hashes and dates of the share stay for 60 more days so that the other phone can be told. On your friend’s phone, your flights disappear the next time it connects, or after 30 days without news from the relay. A screenshot taken earlier cannot be taken back.

**Your friends’ flights** stay separate on your phone: they are not added to your logbook, to the export or to the backup on an instance. The phone’s own system backup may include them.

**To stop:** Flights → Friends → the friend → “Remove this friend”, or Settings → My data → erase everything. Without a connection, the request is kept and sent as soon as possible. If you uninstall the app first, your friend’s access is not ended; reinstall Planar on the same iPhone and the app will end those shares. If you change phones, the keys of the shares may not follow: the app tells you, and only your friend can then end the access, by removing you from their friends.

If you or your friend choose another relay, whoever hosts it is responsible for it.

## The flyplanar.app website

**Audience measurement:** we count visits with Cloudflare Web Analytics. It records the page you open, the site you come from, your country, the type of device, the system, the browser and how long the page takes to show. It uses no cookie, saves nothing on your device and does not follow you from one visit to the next. It tells us whether the page is read and whether it loads fast (legitimate interest). An ad blocker is enough to stop it, and the site works just the same.

**Hosting:** the pages are served by Cloudflare, our processor, which sees your IP address as any host does. It may process this data outside the European Union under its [data protection commitments](https://www.cloudflare.com/cloudflare-customer-dpa/).

**On your device:** the browser keeps a copy of the pages, so that they open without a network. It goes away when you clear the data of the site.

## Retention and deletion

Tracks stay in the logbook until deleted. Flight-status responses are kept for up to 7 days, and downloaded airport diagrams may be reused for 30 days. When you delete a specific flight or track, the app queues the request on the phone and sends it at the next sync; the instance then moves the record to its trash, 30 days by default according to its settings. Resetting “Delete flights and tracks” or “Erase everything” clears the local queue without deleting instance backups. Data already backed up stays available for restore after reconnecting.

A Planar instance deletes a watch after a terminal status or an app deletion request; without either, the watch remains for no more than 24 hours after scheduled arrival. If the phone is offline when deletion happens, Planar does not queue the watch deletion request for later: the instance may keep the watch until it expires, no more than 24 hours after scheduled arrival. The instance makes at most three follow-up checks, around 30 minutes, 90 minutes and 3 hours after estimated arrival, or scheduled arrival if no estimate is available.

In Settings → My data, you can export a readable JSON file containing flights, tracks with their points, non-secret settings and the format version. The share sheet lets you choose a destination; Planar deletes its temporary file after sharing. Provider keys are never included.

The same screen lets you delete downloaded offline maps without deleting flights, delete flights, tracks and points while keeping settings and the bundled world map, or erase everything. Full erasure also deletes persisted settings, secure-storage keys, downloaded maps, raw and temporary tracking files, the local crash report, scheduled notifications, and local widget data and any remaining Live Activity. Reference databases bundled with the app remain. Instance backups are not deleted and can be restored after reconnecting. Deletion is permanent on the phone and cannot start while tracking is in progress. It also ends your shares with friends; if the relay cannot be reached, only the relay’s address and the random identifier and token of each share, without the key that reads it, stay on the phone until the request gets through.

Full erasure also asks the configured Planar instance to delete remote watches, but does not delete flights and tracks already backed up there. If the network is unavailable, the watch deletion request is not queued and the instance may keep a watch until it expires, no more than 24 hours after scheduled arrival; the instance administrator controls its backups and logs. Data already copied to a share destination and the phone’s iCloud or Google backups are not deleted by Planar. Deleting or uninstalling the app does not automatically delete backed-up data on a remote instance or in an operating-system backup.

## Your rights

MetrixMedia is the controller for the relay `relay.flyplanar.app` and for the flyplanar.app website. The relay is used to provide the sharing you ask for and, for IP addresses, to protect the service from abuse (legitimate interest). We sell no data and use none for advertising.

You can ask for access to your data, its correction, erasure or restriction, or object to its processing, at the address below. The relay does not know who you are: finding a share takes its identifier, which only your two phones have. Erasing it from the app is the quickest way. You can also complain to the [CNIL](https://www.cnil.fr/en) or to your country’s authority.

For a Planar instance, whoever hosts it is responsible for the data it holds.

## Permissions, advertising and contact

Location is used for tracking you start. The camera or a selected image is used to read a boarding pass. Notifications deliver local reminders and, if a Planar instance is connected, changes to your upcoming flights. Planar’s app code does not include targeted advertising or audience analytics.

**Publisher:** MetrixMedia.  
**Privacy contact:** [app@metrixmedia.fr](mailto:app@metrixmedia.fr)
