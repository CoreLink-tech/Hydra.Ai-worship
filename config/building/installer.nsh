!macro customInstall
  CreateDirectory "$DOCUMENTS\FreeShow\Bibles"
  IfFileExists "$DOCUMENTS\FreeShow\Bibles\KJV.fsb" +2 0
  CopyFiles /SILENT "$INSTDIR\resources\bibles\KJV.fsb" "$DOCUMENTS\FreeShow\Bibles\KJV.fsb"
!macroend
