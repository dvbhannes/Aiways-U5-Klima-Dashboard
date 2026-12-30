# Aiways U5 Klima & Dashboard

[Deutsch](#deutsch) · [English](#english) · [Beta 4](https://github.com/dvbhannes/Aiways-U5-Klima-Dashboard/releases/tag/v1.0.0-beta.4) · [Issues](https://github.com/dvbhannes/Aiways-U5-Klima-Dashboard/issues)

## Deutsch

**Sprachen in Beta 4** · Die Karte verwendet die Sprache des Home-Assistant-Profils. Unterstützt werden Deutsch, Englisch, Dänisch, Niederländisch, Französisch, Hebräisch und Slowenisch. Bei einer nicht unterstützten Sprache erscheint die Karte auf Englisch. Die Menübezeichnungen in dieser Anleitung sind deutsch. Push-Meldungen und gespeicherte Sensorzustände bleiben unverändert.

**Update von Beta 3** · Nach dem Update Home Assistant neu starten. Die vorhandene Ressource unter Dashboards auf `/u5_climate/card.js?v=1.0.0-beta.4` ändern und den Browser neu laden. Keine zweite Ressource anlegen. Die Karte lädt `translations.js` selbst.

Diese inoffizielle Erweiterung für Home Assistant zeigt den Zustand Deines Aiways U5 und steuert die Vorklimatisierung. **Die ADC-Integration der Aiways Drivers Community muss bereits installiert und mit dem Fahrzeug gekoppelt sein.** ADC übernimmt die Kommunikation mit dem Auto.

| Ansicht | Funktionen |
| --- | --- |
| Fahrzeug | Ladestand, Reichweite, Kilometerstand, Standort, Innenraumtemperatur, 12-V-Spannung und letzte Meldung |
| Details | Reifendruck, Verriegelung, Türen, Motorhaube, Heckklappe, Fenster und Schiebedach |
| Klima | Temperatur, Laufzeit, Sitzheizung, Start und Stopp sowie Wochenplan |
| Mehr | Fahrzeugfarbe, Batteriedaten und 12-V-Push-Benachrichtigungen |

### Installation

Erstelle vor dem Test ein Backup. Wenn Du von der Karte V5.9.4 mit Timer V3 wechselst, notiere die bisherigen Zeiten. Schalte den alten Timer aus, speichere und deaktiviere seine Automation. Die neue Integration startet mit ausgeschaltetem Wochenplan und übernimmt keine YAML-Zeiten.

**Über Marketplace oder HACS**

1. Öffne **Benutzerdefinierte Repositorys** und füge diese Adresse hinzu.

   ```text
   https://github.com/dvbhannes/Aiways-U5-Klima-Dashboard
   ```

2. Wähle **Integration** und suche nach **Aiways U5 Klima & Dashboard**.
3. Installiere die Erweiterung und starte Home Assistant neu.

**Manuell** kannst Du stattdessen den Quellcode der oben verlinkten Beta entpacken. Kopiere den Ordner `custom_components/u5_climate` nach `/config/custom_components/u5_climate` und starte Home Assistant neu. Im File editor kann das Konfigurationsverzeichnis `/homeassistant` heißen.

### Fahrzeug und Testdashboard einrichten

1. Öffne **Einstellungen → Geräte & Dienste → Integration hinzufügen**. Wähle **Aiways U5 Klima & Dashboard** und anschließend Dein ADC-Fahrzeug.
2. Füge unter **Einstellungen → Dashboards → ⋮ → Ressourcen** einmalig dieses **JavaScript-Modul** hinzu. Lade die Seite anschließend neu.

   ```text
   /u5_climate/card.js?v=1.0.0-beta.4
   ```

3. Erstelle unter **Dashboards** ein leeres Dashboard namens **Aiways U5 Test**. Öffne es und wähle **Bearbeiten → Karte hinzufügen → Manuell**.
4. Füge den folgenden Code ein. Ersetze `aiways_u5_demo` durch den Teil Deiner Entitäts-ID zwischen `sensor.` und `_vehicle_status`.

   ```yaml
   type: custom:u5-climate-card
   prefix: aiways_u5_demo
   color: aubergine
   controls: false
   local_images: false
   ```

5. Speichere die Karte und prüfe, ob Fahrzeug und Messwerte stimmen. Zum Speichern von Wochenplan und Batteriewarnungen brauchst Du Administratorrechte.

> [!IMPORTANT]
> **Warum sind „Licht“ und „Status abrufen“ grau?** Die Fernsteuerung ist standardmäßig ausgeschaltet (`controls: false`). Die Karte zeigt weiterhin Fahrzeugdaten an. Du kannst über diese Karte weder ein Lichtsignal auslösen noch den Status manuell abrufen, die Klimatisierung starten oder stoppen. Auch das Aktivieren des Wochenplans ist gesperrt.
>
> **Fernsteuerung einschalten** – Öffne die gewünschte Karte im Bearbeitungsmodus, ersetze im YAML `controls: false` durch `controls: true` und speichere. Die Karte kann jetzt echte Befehle an Dein Fahrzeug senden. Bleibt „Licht“ grau, prüfe unter **Entwicklerwerkzeuge → Aktionen**, ob `adc.body_command` verfügbar ist. Für „Status abrufen“ ist `adc.status` erforderlich.

> **Beide Dashboards greifen auf dasselbe Fahrzeug zu.** Ein Testdashboard ist keine Simulation. Ein gespeicherter Wochenplan läuft auch bei geschlossenem Dashboard weiter. Das Entfernen der Karte oder `controls: false` schaltet ihn nicht aus.

### Klimatimer

Öffne **Klima → Timer**. Aktiviere die gewünschten Wochentage und wähle je eine Startzeit in der Ortszeit von Home Assistant. Temperatur (16–32 °C), Laufzeit (1–10 Minuten), Sitzauswahl und Heizstufe (1–3) gelten für alle aktiven Tage. Schalte **Timer aktivieren** ein und speichere.

- Beta 4 verlangt für den manuellen und den geplanten Start mindestens einen Sitz und eine Heizstufe. Die Sitzheizung wird dabei eingeschaltet.
- 30 Sekunden vorher fragt die Integration den Fahrzeugstatus ab. Zur Startzeit muss der ADC-Klimastatus `bereit` sein. Verpasste Starts werden nicht nachgeholt. Eine andere Uhrzeit am selben Tag ist möglich.
- Der Sensor **U5 Timer …** zeigt das letzte Ergebnis. Den aktuellen Betrieb erkennst Du an `precon_status` mit dem Wert `laeuft`. Eine fehlende Bestätigung schließt einen laufenden Vorgang nicht aus.
- Zum Abschalten **Timer aktivieren** ausschalten und speichern. Eine laufende Klimatisierung bei Bedarf separat über **Stopp** beenden.

### 12-V-Batteriewarnung

Wähle unter **Mehr → 12-V-Batteriewarnung** den passenden Empfänger `mobile_app_…` oder **Aus**. Passe die Grenzwerte an und speichere. Die erste Meldung kann sofort eintreffen.

| Meldung | Standardwert |
| --- | --- |
| Warnung | unter 12,5 V |
| Kritisch | unter 12,2 V |
| Entwarnung | über 12,6 V |

Die Integration prüft den letzten Messwert beim Einrichten, bei Änderungen und alle fünf Minuten. Bei schlafendem Fahrzeug kann der Wert älter sein. Der Warnzustand bleibt über Neustarts erhalten. Nach einer kritischen Meldung erfolgt die Entwarnung erst über der Erholungsgrenze. Android-Nachrichten haben hohe Priorität und können bei einem offline geschalteten Handy verloren gehen. Deaktiviere die bisherige Warn-Automation nach erfolgreichem Test, um doppelte Meldungen zu vermeiden.

### Eigene Fahrzeugbilder

Die Karte enthält KI-generierte Fahrzeugansichten in vier Farben. Die Draufsicht zeigt die Front oben. Für eigene Bilder lege acht WebP-Dateien in `/config/www/u5-bilder/` ab und setze `local_images: true`. Verwende für jede Farbe zwei Dateien, etwa `aubergine-0.webp` für die Frontansicht und `aubergine-1.webp` für die Draufsicht. Die vier Farbnamen sind `aubergine`, `teal`, `black` und `white`. Verwende im öffentlich erreichbaren Ordner nur dafür geeignete Bilder.

### Fehler beheben und zurückwechseln

- **Kein Fahrzeug** – Prüfe, ob die ADC-Sensoren mit den Endungen `_vehicle_status`, `_precon_status` und `_precon_result` denselben Präfix und denselben ADC-Eintrag haben.
- **Karte fehlt** – Prüfe die Moduladresse und lade den Browser mit Strg + F5 neu.
- **Start fehlgeschlagen** – Prüfe die Attribute von `precon_result`, insbesondere `reason` und `bcm_fail_text`. Die Integration erwartet `adc.status` und `adc.precon_start` mit Befehls-ID in der Startantwort.
- **Kein Push** – Prüfe den ADC-Sensor `sensor.<prefix>_12v_voltage`, die Companion-App und die Benachrichtigungsrechte.
- **Zurück zu V3** – Deaktiviere den neuen Plan und speichere. Entferne den neuen Integrationseintrag, die Testkarte und deren Ressource. Aktiviere erst dann die alte Automation und den alten Plan wieder. Behalte ADC installiert.

[Zurück nach oben](#aiways-u5-klima--dashboard)

---

## English

**Languages in Beta 4** · The card follows your Home Assistant profile language. It supports German, English, Danish, Dutch, French, Hebrew and Slovenian. Unsupported languages fall back to English. German menu labels in this guide refer to the original interface. Push notifications and stored sensor states remain unchanged.

**Upgrading from Beta 3** · Restart Home Assistant after updating. Change the existing dashboard resource to `/u5_climate/card.js?v=1.0.0-beta.4` and refresh the browser. The card imports `translations.js` automatically. Do not register a second resource.

This unofficial Home Assistant integration displays vehicle data and controls preconditioning for the Aiways U5. **Install the Aiways Drivers Community integration (ADC) and pair your vehicle first.** ADC handles communication with the car.

| View | Features |
| --- | --- |
| Fahrzeug · Vehicle | Charge, range, odometer, location, cabin temperature, 12 V voltage and last update |
| Details | Tire pressure, locks, doors, hood, tailgate, windows and sunroof |
| Klima · Climate | Temperature, duration, heated seats, start, stop and weekly schedule |
| Mehr · More | Vehicle color, battery data and 12 V push notifications |

### Installation options

Back up Home Assistant first. If you use card V5.9.4 with timer V3, record your existing times. Switch off the old timer, save and disable its automation. The new schedule starts disabled. Existing YAML schedules are not imported.

**Marketplace or HACS**

1. Open **Custom repositories** and add the following URL.

   ```text
   https://github.com/dvbhannes/Aiways-U5-Klima-Dashboard
   ```

2. Select **Integration** and search for **Aiways U5 Klima & Dashboard**.
3. Install the integration and restart Home Assistant.

**Manual installation** is also available. Extract the source archive from the beta release linked above. Copy the entire `custom_components/u5_climate` folder to `/config/custom_components/u5_climate` and restart Home Assistant. File editor may show the configuration directory as `/homeassistant`.

### Set up your vehicle and test dashboard

1. Go to **Settings → Devices & services → Add integration**. Select **Aiways U5 Klima & Dashboard** and choose your ADC vehicle.
2. Under **Settings → Dashboards → ⋮ → Resources**, register the following **JavaScript module** once. Reload the page.

   ```text
   /u5_climate/card.js?v=1.0.0-beta.4
   ```

3. Create a blank dashboard named **Aiways U5 Test**. Open it and choose **Edit → Add card → Manual**.
4. Paste the following YAML. Replace `aiways_u5_demo` with the part of your entity ID between `sensor.` and `_vehicle_status`.

   ```yaml
   type: custom:u5-climate-card
   prefix: aiways_u5_demo
   color: aubergine
   controls: false
   local_images: false
   ```

5. Save the card and check the vehicle and its readings. Saving a schedule or battery alert settings requires administrator privileges.

> [!IMPORTANT]
> **Why are “Licht” (flash lights) and “Status abrufen” (refresh status) greyed out?** Remote control is off by default (`controls: false`). The card still displays vehicle data. You cannot use this card to flash the lights, request a status update, start or stop preconditioning, or enable a weekly schedule.
>
> **Enable remote control** – Edit the card you want to use, replace `controls: false` with `controls: true` in its YAML and save. The card can now send real commands to your vehicle. If “Licht” stays greyed out, check **Developer tools → Actions** for `adc.body_command`. “Status abrufen” requires `adc.status`.

> **Both dashboards use the same car.** A test dashboard still controls real hardware. A saved schedule runs even when the dashboard is closed. Removing the card or setting `controls: false` leaves the schedule active.

### Weekly climate schedule

Open **Klima → Timer**. Enable the days you need and select one start time per day using Home Assistant local time. Temperature (16–32 °C), duration (1–10 minutes), seat selection and heating level (1–3) apply to all enabled days. Switch on **Timer aktivieren** and save with **Speichern**.

- Beta 4 requires at least one seat and a heating level for both manual and scheduled starts. This turns on the selected seat heater.
- The integration requests vehicle status 30 seconds before the scheduled start. The ADC climate status must be `bereit` (ready) at the scheduled time. Missed starts are skipped. You can schedule a different time on the same day.
- The **U5 Timer …** sensor shows the last outcome. Check `precon_status` for `laeuft` (running) to see current operation. A missing confirmation does not rule out an active session.
- To disable the schedule, turn off **Timer aktivieren** and save. Use **Stopp** separately to end an active session if needed.

### 12 V battery alerts

Under **Mehr → 12-V-Batteriewarnung**, choose a `mobile_app_…` recipient or **Aus** (off). Adjust the thresholds and save. You may receive an alert immediately.

| Notification | Default |
| --- | --- |
| Warning | below 12.5 V |
| Critical | below 12.2 V |
| Recovery | above 12.6 V |

The integration checks the latest reading at setup, on changes and every five minutes. A sleeping car may report an older value. The alert state survives restarts. After a critical alert, recovery requires a reading above the recovery threshold. High-priority Android notifications can be lost when the phone is offline. Disable any previous battery automation after testing to avoid duplicate notifications.

### Custom vehicle images

The card includes AI-generated vehicle illustrations in four colors. The overhead view faces up. To use your own images, place eight WebP files in `/config/www/u5-bilder/` and set `local_images: true`. Use two files per color, for example `aubergine-0.webp` for the front view and `aubergine-1.webp` for the top view. The four color names are `aubergine`, `teal`, `black` and `white`. Only use images suitable for public access in this folder.

### Troubleshooting and rollback

- **No vehicle found** – Check that the ADC sensors ending in `_vehicle_status`, `_precon_status` and `_precon_result` share a prefix and belong to the same ADC entry.
- **Card missing** – Check the module URL and force a browser refresh with Ctrl + F5.
- **Start failed** – Inspect the `precon_result` attributes, especially `reason` and `bcm_fail_text`. The integration requires `adc.status` and `adc.precon_start` with a command ID in the start response.
- **No push notifications** – Check the ADC sensor `sensor.<prefix>_12v_voltage`, Companion App registration and notification permissions.
- **Return to V3** – Disable and save the new schedule. Remove the new integration entry, test card and its resource. Only then re-enable the old automation and schedule. Keep ADC installed.

### Tests · Python 3 & Node.js

Lokale Tests mit simulierten Zuständen ohne Fahrzeugzugriff.<br>
Local tests use simulated states and send no commands to the vehicle.

```sh
python3 -m unittest discover -s tests
node tests/gate.cjs
node tests/week.cjs
node tests/battery.cjs
node tests/translations.cjs
```

[Deutsch](#deutsch) · [English](#english)

Thanks to [@djnuller](https://github.com/djnuller) for the Danish translation and the multilingual dashboard in [PR #1](https://github.com/dvbhannes/Aiways-U5-Klima-Dashboard/pull/1).

Danke an @djnuller für die Korrekturen zur hebräischen Darstellung und zum Wochenbeginn in [PR #2](https://github.com/dvbhannes/Aiways-U5-Klima-Dashboard/pull/2). Die Karte übernimmt einen ausdrücklich eingestellten ersten Wochentag. Sonst beginnt die Anzeige am Montag. Gespeicherte Zeiten bleiben dem jeweiligen Wochentag zugeordnet.

Thanks to @djnuller for the Hebrew layout and week start fixes in PR #2. The card respects an explicitly selected first weekday and otherwise displays Monday first. Saved times remain assigned to their original weekdays.
