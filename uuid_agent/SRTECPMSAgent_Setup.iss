[Setup]
; --- Application Identity ---
AppName=SRTEC PMS Agent
AppVersion=1.0.0
DefaultDirName={autopf}\SRTEC PMS Agent
DefaultGroupName=SRTEC PMS Agent
OutputBaseFilename=SRTECPMSAgent_Setup

; --- Installer Settings ---
Compression=lzma
SolidCompression=yes
PrivilegesRequired=admin

[Files]
; --- Your Executable ---
; Change "Source" to the exact path of your compiled agent.exe!
Source: "D:\gbt\srtec_pms_report\uuid_agent\agent.exe"; DestDir: "{app}"; Flags: ignoreversion

[Registry]
; --- Background Auto-Start ---
; Registers "SRTECPMSAgent" to start silently every time the PC boots up.
Root: HKLM; Subkey: "SOFTWARE\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "SRTECPMSAgent"; ValueData: """{app}\agent.exe"""; Flags: uninsdeletevalue

[Run]
; --- Immediate Startup ---
; Starts the SRTEC PMS Agent automatically right after installation finishes.
Filename: "{app}\agent.exe"; Description: "Start the SRTEC PMS Agent now"; Flags: nowait postinstall skipifsilent