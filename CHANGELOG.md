# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Fixed

- An error of Gladys right after the connection (restart, too many requests) no longer stops the integration.

## [1.1.0] - 2026-12-04

### Added

- First version of the NIU (scooters) integration, created from the Gladys JavaScript template.
- One device per scooter of the NIU account (cloud only): battery, charging, speed, estimated range and locked state, refreshed at the configured interval.
- Scene triggers: charging started, charging ended, battery low, scooter offline.
- Scene action: refresh the scooters. Configuration action: test the NIU connection.
- Dashboard widget "NIU scooters": live battery, status list and refresh button.
- Manifest texts, documentation and messages in English, French, German and Spanish; new cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1): no bump needed.

### Removed

- The template's demo code (weather station, plug, light, switch, motion sensor, camera, Open-Meteo driver) with its manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-niu-scooters/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-niu-scooters/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-niu-scooters/releases/tag/v1.1.0
