# NIU (scooters)

Battery, range and status of your NIU electric scooters, read from the NIU cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **NIU (scooters)** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and sign in with the account of the NIU mobile app:

- **NIU account**: the e-mail or phone number of the account;
- **Password**: stored as a secret, sent to NIU hashed (MD5), never logged;
- **Country calling code**: the one of the account (33 France, 49 Germany, 34 Spain);
- **Refresh interval**: how often the NIU cloud is read (60 s minimum, 300 s by default);
- **Low battery threshold**: level under which the _Battery low_ trigger fires.

Use **Test the NIU connection** to check the account. NIU has no local API: the integration only works through the cloud, so Gladys needs Internet access.

## Usage

Run a scan in Gladys: every scooter of the account shows up as a device with its **battery** (%), **charging** state, **speed** (km/h), estimated **range** (km) and **locked** state. Add them to your dashboards. The states are refreshed at the configured interval.

## Scenes and dashboards

**Triggers** (each can be filtered on one scooter; variables: `scooter_name`, `battery_level`): _Charging started_, _Charging ended_, _Battery low_, _Scooter offline_. They fire once per change, never on the first read after a start.

**Action**: _Refresh the scooters_ reads the cloud now and returns the number of scooters read.

**Widget** _NIU scooters_: live battery of each scooter, a status list (charging, locked, offline) and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-niu-scooters/issues). This integration is not affiliated with NIU; it uses the private API of the NIU app, which can change without notice.
