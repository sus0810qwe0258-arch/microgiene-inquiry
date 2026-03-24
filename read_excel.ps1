$ErrorActionPreference = "Stop"
try {
    $path = "C:\Users\USER\Desktop\전산자료\제조품 로트번호 기준 (2026.02.24).xlsx"
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    $workbook = $excel.Workbooks.Open($path)
    $worksheet = $workbook.Sheets.Item(1)

    Write-Host "--- Top 20 Rows ---"
    for ($r = 1; $r -le 20; $r++) {
        $rowText = ""
        for ($c = 1; $c -le 5; $c++) {
            $val = $worksheet.Cells.Item($r, $c).Text
            $rowText += "$val`t"
        }
        Write-Host $rowText
    }
} finally {
    if ($workbook) { $workbook.Close($false) }
    if ($excel) { 
        $excel.Quit() 
        [System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null
    }
}
