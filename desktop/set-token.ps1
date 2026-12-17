param(
    [string]$Target = "LangMaster:GitHubToken",
    [string]$Token = "",
    [switch]$Delete
)

# Stores the GitHub token in Windows Credential Manager as a generic credential.
# ASCII only. The token is entered hidden (Read-Host -AsSecureString) or via -Token.

$ErrorActionPreference = "Stop"

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;

public static class CredWriter {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct CREDENTIAL {
        public int Flags;
        public int Type;
        public string TargetName;
        public string Comment;
        public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
        public int CredentialBlobSize;
        public IntPtr CredentialBlob;
        public int Persist;
        public int AttributeCount;
        public IntPtr Attributes;
        public string TargetAlias;
        public string UserName;
    }

    [DllImport("advapi32.dll", EntryPoint = "CredWriteW", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern bool CredWriteW(ref CREDENTIAL credential, int flags);

    [DllImport("advapi32.dll", EntryPoint = "CredDeleteW", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern bool CredDeleteW(string target, int type, int flags);

    public static int Write(string target, string secret) {
        byte[] bytes = Encoding.UTF8.GetBytes(secret);
        IntPtr blob = Marshal.AllocHGlobal(bytes.Length);
        try {
            Marshal.Copy(bytes, 0, blob, bytes.Length);
            CREDENTIAL c = new CREDENTIAL();
            c.Flags = 0;
            c.Type = 1;
            c.TargetName = target;
            c.Comment = "GitHub token for Language Shushuzhe automation";
            c.CredentialBlobSize = bytes.Length;
            c.CredentialBlob = blob;
            c.Persist = 2;
            c.UserName = "github";
            if (CredWriteW(ref c, 0)) return 0;
            return Marshal.GetLastWin32Error();
        } finally {
            Marshal.FreeHGlobal(blob);
        }
    }

    public static bool Delete(string target) {
        return CredDeleteW(target, 1, 0);
    }
}
"@

if ($Delete) {
    $ok = [CredWriter]::Delete($Target)
    if ($ok) { Write-Host "Removed credential: $Target" } else { Write-Host "Credential not found or could not be removed: $Target" }
    exit 0
}

if (-not $Token) {
    $sec = Read-Host "Paste GitHub token (input hidden)" -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    try {
        $Token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
}
$Token = $Token.Trim()
if (-not $Token) { Write-Host "Empty token, nothing saved."; exit 1 }

$err = [CredWriter]::Write($Target, $Token)
if ($err -eq 0) {
    Write-Host "Token saved to Windows Credential Manager: $Target"
    exit 0
} else {
    Write-Host "Failed to save credential (Win32 error $err)."
    exit 1
}
