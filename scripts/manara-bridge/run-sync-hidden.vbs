Set fso = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
batPath = fso.BuildPath(scriptDir, "run-sync.bat")
Set shell = CreateObject("WScript.Shell")
' Window style 0 = completely hidden (no black console window), waitOnReturn = True
exitCode = shell.Run("""" & batPath & """", 0, True)
WScript.Quit exitCode
