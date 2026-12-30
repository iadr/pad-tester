# PadChecker
Static, client-side controller battery and input diagnostics. Serve dist/ over HTTPS or localhost. WebHID and optionally Web Bluetooth require a supporting browser and user authorization. Nintendo Switch (original generation) and 8BitDo supported HID protocols, plus Sony DS4 and DualSense. Gamepad API does not provide battery data.

Run protocol tests with node tests/protocol.cjs. Tests use synthetic reports, not connected hardware.

Protocol references: SDL hidapi Switch and 8BitDo drivers, Linux hid-playstation driver, https://github.com/MiguelSanzBr/8bitdo-ultimate2-linux/blob/main/docs/PROTOCOL.md (experimental Ultimate 2 dongle battery query), MDN HIDInputReportEvent.
