# NIU (scooters)

Akku, Reichweite und Status Ihrer NIU-Elektroroller, gelesen aus der NIU-Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **NIU (scooters)** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und melden Sie sich mit dem Konto der NIU-App an:

- **NIU-Konto**: E-Mail oder Telefonnummer des Kontos;
- **Passwort**: als Geheimnis gespeichert, gehasht (MD5) an NIU gesendet, nie protokolliert;
- **Ländervorwahl**: die des Kontos (33 Frankreich, 49 Deutschland, 34 Spanien);
- **Aktualisierungsintervall**: wie oft die NIU-Cloud gelesen wird (mindestens 60 s, standardmäßig 300 s);
- **Schwelle für schwachen Akku**: Wert, unter dem der Auslöser _Akku schwach_ auslöst.

Mit **NIU-Verbindung testen** prüfen Sie das Konto. NIU hat keine lokale API: Die Integration funktioniert nur über die Cloud, Gladys braucht also Internetzugang.

## Verwendung

Starten Sie eine Suche in Gladys: Jeder Roller des Kontos erscheint als Gerät mit **Akku** (%), **Ladezustand**, **Geschwindigkeit** (km/h), geschätzter **Reichweite** (km) und Status **gesperrt**. Fügen Sie sie Ihren Dashboards hinzu. Die Werte werden im eingestellten Intervall aktualisiert.

## Szenen und Dashboards

**Auslöser** (auf einen Roller filterbar; Variablen: `scooter_name`, `battery_level`): _Ladevorgang gestartet_, _Ladevorgang beendet_, _Akku schwach_, _Roller offline_. Sie lösen einmal pro Änderung aus, nie beim ersten Lesen nach einem Start.

**Aktion**: _Roller aktualisieren_ liest die Cloud sofort und liefert die Anzahl der gelesenen Roller.

**Widget** _NIU-Roller_: Live-Akkustand jedes Rollers, eine Statusliste (lädt, gesperrt, offline) und eine Aktualisieren-Taste.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Forum der Gladys-Community](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-niu-scooters/issues). Diese Integration ist nicht mit NIU verbunden; sie nutzt die private API der NIU-App, die sich ohne Vorankündigung ändern kann.
