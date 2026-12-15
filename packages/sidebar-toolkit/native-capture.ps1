param(
  [string]$ResultPath = '',
  [switch]$SelfTest
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class DshNative {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
}
"@
[DshNative]::SetProcessDPIAware() | Out-Null

$script:resultWritten = $false

function Write-CaptureResult {
  param([hashtable]$Value)
  if ($script:resultWritten) { return }
  $script:resultWritten = $true
  if ([string]::IsNullOrWhiteSpace($ResultPath)) { return }
  $json = $Value | ConvertTo-Json -Compress
  $tmp = $ResultPath + '.tmp'
  [System.IO.File]::WriteAllText($tmp, $json, (New-Object System.Text.UTF8Encoding($false)))
  Move-Item -LiteralPath $tmp -Destination $ResultPath -Force
}

function Test-CaptureSelection {
  param($Selection)
  return ($null -ne $Selection -and $Selection.Width -ge 8 -and $Selection.Height -ge 8)
}

function Get-CaptureKeyAction {
  param([System.Windows.Forms.Keys]$Key, $Selection)
  if ($Key -eq [System.Windows.Forms.Keys]::Escape) { return 'cancel' }
  if ($Key -eq [System.Windows.Forms.Keys]::Enter) {
    if (Test-CaptureSelection $Selection) { return 'confirm' }
    return 'none'
  }
  return 'none'
}

function Get-ButtonLayout {
  param([int]$FormWidth, [int]$FormHeight, [System.Drawing.Rectangle]$Selection)
  $buttonSize = 36
  $spacing = 6
  $gap = 6
  $rowWidth = 3 * $buttonSize + 2 * $spacing
  $rowHeight = $buttonSize
  $x = $Selection.Left + [int](($Selection.Width - $rowWidth) / 2)
  if ($x -lt 0) { $x = 0 }
  if ($x + $rowWidth -gt $FormWidth) { $x = $FormWidth - $rowWidth }
  if ($x -lt 0) { $x = 0 }
  $y = $Selection.Bottom + $gap
  $above = $false
  if ($y + $rowHeight -gt $FormHeight) {
    $y = $Selection.Top - $gap - $rowHeight
    $above = $true
  }
  if ($y -lt 0 -or $y + $rowHeight -gt $FormHeight) { return $null }
  return @{ X = $x; Y = $y; Width = $rowWidth; Height = $rowHeight; Above = $above; Spacing = $spacing; ButtonSize = $buttonSize }
}

function Save-CaptureCrop {
  param([System.Drawing.Bitmap]$Full, [System.Drawing.Rectangle]$Selection, [string]$Path)
  $crop = $Full.Clone($Selection, $Full.PixelFormat)
  try {
    $crop.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  } finally {
    $crop.Dispose()
  }
}

function Copy-CaptureCrop {
  param([System.Drawing.Bitmap]$Full, [System.Drawing.Rectangle]$Selection)
  $crop = $Full.Clone($Selection, $Full.PixelFormat)
  try {
    for ($attempt = 0; $attempt -lt 3; $attempt += 1) {
      try {
        [System.Windows.Forms.Clipboard]::SetImage($crop)
        return
      } catch {
        if ($attempt -eq 2) { throw }
        Start-Sleep -Milliseconds 150
      }
    }
  } finally {
    $crop.Dispose()
  }
}

function Enable-CaptureDoubleBuffer {
  param([System.Windows.Forms.Form]$Form)
  $prop = [System.Windows.Forms.Control].GetProperty(
    'DoubleBuffered',
    [System.Reflection.BindingFlags]'NonPublic,Instance'
  )
  if ($null -eq $prop) { throw 'Control.DoubleBuffered property was not found' }
  $prop.SetValue($Form, $true)
  $actual = $prop.GetValue($Form)
  if ($actual -ne $true) { throw 'DoubleBuffered did not become true' }
}

function Invoke-NativeSelfTest {
  $vs = [System.Windows.Forms.SystemInformation]::VirtualScreen
  Write-Output ("virtual=" + $vs.Left + "," + $vs.Top + "," + $vs.Width + "," + $vs.Height)
  $bufferForm = New-Object System.Windows.Forms.Form
  try {
    Enable-CaptureDoubleBuffer $bufferForm
    $prop = [System.Windows.Forms.Control].GetProperty(
      'DoubleBuffered',
      [System.Reflection.BindingFlags]'NonPublic,Instance'
    )
    $doubleBuffered = $prop.GetValue($bufferForm)
    Write-Output ("doubleBuffered=" + $doubleBuffered)
    if ($doubleBuffered -ne $true) { throw 'DoubleBuffered must be True' }
  } finally {
    $bufferForm.Dispose()
  }
  $emptyEnter = Get-CaptureKeyAction ([System.Windows.Forms.Keys]::Enter) ([System.Drawing.Rectangle]::Empty)
  if ($emptyEnter -ne 'none') { throw 'no-selection Enter must be ignored' }
  $smallEnter = Get-CaptureKeyAction ([System.Windows.Forms.Keys]::Enter) (New-Object System.Drawing.Rectangle 0, 0, 4, 4)
  if ($smallEnter -ne 'none') { throw 'tiny selection Enter must be ignored' }
  $validEnter = Get-CaptureKeyAction ([System.Windows.Forms.Keys]::Enter) (New-Object System.Drawing.Rectangle 0, 0, 400, 300)
  if ($validEnter -ne 'confirm') { throw 'valid selection Enter must confirm' }
  $escape = Get-CaptureKeyAction ([System.Windows.Forms.Keys]::Escape) ($null)
  if ($escape -ne 'cancel') { throw 'Escape must cancel' }
  Write-Output 'keyEnter=empty->none;valid->confirm;escape->cancel'

  $bottom = Get-ButtonLayout 1920 1080 (New-Object System.Drawing.Rectangle 100, 1000, 400, 60)
  if ($bottom.Y + $bottom.Height -gt 1000 -or $bottom.Y -lt 0 -or $bottom.Y + $bottom.Height -gt 1080) { throw 'bottom selection buttons out of bounds or covering' }
  $top = Get-ButtonLayout 1920 1080 (New-Object System.Drawing.Rectangle 100, 10, 400, 300)
  if ($top.Y -lt 310 -or $top.Y + $top.Height -gt 1080) { throw 'top selection buttons wrong side' }
  $right = Get-ButtonLayout 1920 1080 (New-Object System.Drawing.Rectangle 1850, 100, 60, 200)
  if ($right.X -lt 0 -or $right.X + $right.Width -gt 1920) { throw 'right selection buttons out of screen' }
  $whole = Get-ButtonLayout 1920 1080 (New-Object System.Drawing.Rectangle 0, 0, 1920, 1080)
  if ($null -ne $whole) { throw 'whole selection has no free button row and must hide the buttons' }
  Write-Output ("buttons=bottom->y" + $bottom.Y + ";top->y" + $top.Y + ";right->x" + $right.X + ";whole->hidden")

  $shot = New-Object System.Drawing.Bitmap $vs.Width, $vs.Height
  $g = [System.Drawing.Graphics]::FromImage($shot)
  $g.CopyFromScreen($vs.Left, $vs.Top, 0, 0, $vs.Size)
  $g.Dispose()
  $sx = [Math]::Max(0, $vs.Width - 500)
  $sy = [Math]::Max(0, $vs.Height - 400)
  $sel = New-Object System.Drawing.Rectangle $sx, $sy, 400, 300
  $tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("dsh-native-selftest-" + [guid]::NewGuid().ToString() + ".png")
  Save-CaptureCrop $shot $sel $tmp
  $check = [System.Drawing.Image]::FromFile($tmp)
  $w = $check.Width; $h = $check.Height
  $check.Dispose()
  Remove-Item -LiteralPath $tmp -Force
  if ($w -ne 400 -or $h -ne 300) { throw "saved crop is ${w}x${h}" }
  Write-Output ("virtualCrop=" + $w + "x" + $h + ";saved=true")
  Copy-CaptureCrop $shot $sel
  $clip = [System.Windows.Forms.Clipboard]::GetImage()
  if ($null -eq $clip) { throw 'clipboard image missing' }
  $cw = $clip.Width; $ch = $clip.Height
  $clip.Dispose()
  [System.Windows.Forms.Clipboard]::Clear()
  $shot.Dispose()
  if ($cw -ne 400 -or $ch -ne 300) { throw "clipboard crop is ${cw}x${ch}" }
  Write-Output ("clipboardCrop=" + $cw + "x" + $ch)
  Write-Output 'selftest=ok'
}

if ($SelfTest) {
  Invoke-NativeSelfTest
  exit 0
}

function New-CaptureButton {
  param([string]$Action, [string]$Tooltip)
  $button = New-Object System.Windows.Forms.Button
  $button.Size = New-Object System.Drawing.Size 36, 36
  $button.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
  $button.FlatAppearance.BorderSize = 1
  $button.FlatAppearance.BorderColor = [System.Drawing.Color]::FromArgb(90, 255, 255, 255)
  $button.BackColor = [System.Drawing.Color]::FromArgb(235, 24, 24, 24)
  $button.ForeColor = [System.Drawing.Color]::White
  $button.Text = ''
  $button.TabStop = $false
  $button.Cursor = [System.Windows.Forms.Cursors]::Hand
  $button.Visible = $false
  $button.Tag = $Action
  $button.Add_Paint({
    param($sender, $e)
    $g = $e.Graphics
    $pen = $script:iconPen
    switch ($sender.Tag) {
      'save' {
        $g.DrawLine($pen, 18, 8, 18, 23)
        $g.DrawLine($pen, 12, 17, 18, 23)
        $g.DrawLine($pen, 24, 17, 18, 23)
        $g.DrawLine($pen, 10, 27, 26, 27)
      }
      'copy' {
        $g.DrawLine($pen, 9, 19, 16, 26)
        $g.DrawLine($pen, 16, 26, 27, 11)
      }
      'cancel' {
        $g.DrawLine($pen, 11, 11, 25, 25)
        $g.DrawLine($pen, 25, 11, 11, 25)
      }
    }
  })
  $tip = New-Object System.Windows.Forms.ToolTip
  $tip.SetToolTip($button, $Tooltip)
  return $button
}

function Update-CaptureButtons {
  if (-not (Test-CaptureSelection $script:selection)) {
    foreach ($button in @($script:btnSave, $script:btnCopy, $script:btnCancel)) {
      if ($null -ne $button) { $button.Visible = $false }
    }
    return
  }
  $layout = Get-ButtonLayout $script:form.ClientSize.Width $script:form.ClientSize.Height $script:selection
  if ($null -eq $layout) {
    foreach ($button in @($script:btnSave, $script:btnCopy, $script:btnCancel)) {
      if ($null -ne $button) { $button.Visible = $false }
    }
    return
  }
  $buttons = @($script:btnSave, $script:btnCopy, $script:btnCancel)
  for ($index = 0; $index -lt $buttons.Count; $index += 1) {
    $buttons[$index].Location = New-Object System.Drawing.Point -ArgumentList (($layout.X + $index * ($layout.ButtonSize + $layout.Spacing)), $layout.Y)
    $buttons[$index].Visible = $true
    $buttons[$index].BringToFront()
  }
}

function Invoke-CaptureConfirm {
  if (-not (Test-CaptureSelection $script:selection)) { return }
  try {
    Copy-CaptureCrop $script:full $script:selection
    Write-CaptureResult @{ action = 'copy' }
    $script:form.Close()
  } catch {
    Write-CaptureResult @{ action = 'error'; code = 'clipboard-failed'; detail = $_.Exception.Message }
    $script:form.Close()
  }
}

function Invoke-CaptureSave {
  if (-not (Test-CaptureSelection $script:selection)) { return }
  $dialog = New-Object System.Windows.Forms.SaveFileDialog
  $dialog.Filter = 'PNG image (*.png)|*.png'
  $dialog.DefaultExt = 'png'
  $dialog.AddExtension = $true
  $dialog.FileName = 'Screenshot.png'
  $dialog.Title = '保存截图 / Save screenshot'
  $dialog.OverwritePrompt = $true
  $dialog.RestoreDirectory = $true
  try {
    if ($dialog.ShowDialog($script:form) -ne [System.Windows.Forms.DialogResult]::OK) { return }
    try {
      Save-CaptureCrop $script:full $script:selection $dialog.FileName
      Write-CaptureResult @{ action = 'save'; path = $dialog.FileName }
      $script:form.Close()
    } catch {
      Write-CaptureResult @{ action = 'error'; code = 'save-failed'; detail = $_.Exception.Message }
      $script:form.Close()
    }
  } finally {
    $dialog.Dispose()
  }
}

function Invoke-CaptureCancel {
  Write-CaptureResult @{ action = 'cancel' }
  $script:form.Close()
}

try {
  $script:vs = [System.Windows.Forms.SystemInformation]::VirtualScreen
  $script:full = New-Object System.Drawing.Bitmap $script:vs.Width, $script:vs.Height
  $g = [System.Drawing.Graphics]::FromImage($script:full)
  $g.CopyFromScreen($script:vs.Left, $script:vs.Top, 0, 0, $script:vs.Size)
  $g.Dispose()

  $script:form = New-Object System.Windows.Forms.Form
  $script:form.Text = 'DeepSeek Harness Screenshot'
  $script:form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::None
  $script:form.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
  $script:form.Bounds = $script:vs
  $script:form.TopMost = $true
  $script:form.ShowInTaskbar = $false
  $script:form.KeyPreview = $true
  $script:form.BackColor = [System.Drawing.Color]::Black
  $script:form.AutoScaleMode = [System.Windows.Forms.AutoScaleMode]::None
  $script:form.Cursor = [System.Windows.Forms.Cursors]::Cross
  $script:form.BackgroundImage = $script:full
  $script:form.BackgroundImageLayout = [System.Windows.Forms.ImageLayout]::None
  Enable-CaptureDoubleBuffer $script:form
  $script:selection = [System.Drawing.Rectangle]::Empty
  $script:selecting = $false
  $script:start = [System.Drawing.Point]::Empty

  $script:dimBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(105, 0, 0, 0))
  $script:borderPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 2
  $script:iconPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 2
  $script:sizeFont = New-Object -TypeName System.Drawing.Font -ArgumentList 'Segoe UI', 12
  $script:hintFont = New-Object -TypeName System.Drawing.Font -ArgumentList 'Segoe UI', 11
  $script:hintBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(190, 0, 0, 0))

  $script:btnSave = New-CaptureButton 'save' '下载 / Save as'
  $script:btnCopy = New-CaptureButton 'copy' '确认并复制 / Confirm and copy'
  $script:btnCancel = New-CaptureButton 'cancel' '取消 / Cancel'
  $script:btnSave.Add_Click({ Invoke-CaptureSave })
  $script:btnCopy.Add_Click({ Invoke-CaptureConfirm })
  $script:btnCancel.Add_Click({ Invoke-CaptureCancel })
  $script:form.Controls.Add($script:btnSave)
  $script:form.Controls.Add($script:btnCopy)
  $script:form.Controls.Add($script:btnCancel)

  $script:form.Add_Paint({
    param($sender, $e)
    $g = $e.Graphics
    if (Test-CaptureSelection $script:selection) {
      $g.ExcludeClip($script:selection)
      $g.FillRectangle($script:dimBrush, 0, 0, $script:form.ClientSize.Width, $script:form.ClientSize.Height)
      $g.ResetClip()
      $g.DrawRectangle($script:borderPen, $script:selection)
      $label = [string]$script:selection.Width + ' × ' + [string]$script:selection.Height
      $size = $g.MeasureString($label, $script:sizeFont)
      $lx = $script:selection.Left
      $ly = $script:selection.Top - [int]$size.Height - 6
      if ($ly -lt 0) { $ly = $script:selection.Top + 4 }
      if ($lx + $size.Width + 8 -gt $script:form.ClientSize.Width) { $lx = $script:form.ClientSize.Width - [int]$size.Width - 8 }
      $g.FillRectangle($script:dimBrush, $lx, $ly, [int]$size.Width + 8, [int]$size.Height)
      $g.DrawString($label, $script:sizeFont, [System.Drawing.Brushes]::White, $lx + 4, $ly)
    } else {
      $g.FillRectangle($script:dimBrush, 0, 0, $script:form.ClientSize.Width, $script:form.ClientSize.Height)
    }
    $hint = '拖动选择区域 · 回车确认 · Esc 取消 / Drag to select · Enter to confirm · Esc to cancel'
    $hintSize = $g.MeasureString($hint, $script:hintFont)
    $hx = [int](($script:form.ClientSize.Width - $hintSize.Width) / 2)
    $hx = [Math]::Max(0, $hx)
    $hy = 16
    $g.FillRectangle($script:hintBrush, $hx - 10, $hy - 4, [int]$hintSize.Width + 20, [int]$hintSize.Height + 8)
    $g.DrawString($hint, $script:hintFont, [System.Drawing.Brushes]::White, $hx, $hy)
  })

  $script:form.Add_MouseDown({
    param($sender, $e)
    if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Right) {
      Invoke-CaptureCancel
      return
    }
    if ($e.Button -ne [System.Windows.Forms.MouseButtons]::Left) { return }
    $script:selecting = $true
    $script:start = $e.Location
    $script:selection = New-Object System.Drawing.Rectangle $e.X, $e.Y, 0, 0
    Update-CaptureButtons
    $script:form.Invalidate()
  })
  $script:form.Add_MouseMove({
    param($sender, $e)
    if (-not $script:selecting) { return }
    $old = $script:selection
    $x = [Math]::Min($script:start.X, $e.X)
    $y = [Math]::Min($script:start.Y, $e.Y)
    $w = [Math]::Abs($e.X - $script:start.X)
    $h = [Math]::Abs($e.Y - $script:start.Y)
    $new = New-Object System.Drawing.Rectangle $x, $y, $w, $h
    $script:selection = $new
    $invalid = [System.Drawing.Rectangle]::Union($old, $new)
    $invalid.Inflate(40, 40)
    $script:form.Invalidate($invalid)
  })
  $script:form.Add_MouseUp({
    param($sender, $e)
    if (-not $script:selecting) { return }
    $script:selecting = $false
    if (-not (Test-CaptureSelection $script:selection)) {
      $script:selection = [System.Drawing.Rectangle]::Empty
    }
    Update-CaptureButtons
    $script:form.Invalidate()
  })
  $script:form.Add_KeyDown({
    param($sender, $e)
    $action = Get-CaptureKeyAction $e.KeyCode $script:selection
    if ($action -eq 'cancel') {
      $e.SuppressKeyPress = $true
      Invoke-CaptureCancel
    } elseif ($action -eq 'confirm') {
      $e.SuppressKeyPress = $true
      Invoke-CaptureConfirm
    } elseif ($e.KeyCode -eq [System.Windows.Forms.Keys]::Enter) {
      $e.SuppressKeyPress = $true
    }
  })
  $script:form.Add_FormClosing({
    param($sender, $e)
    if (-not $script:resultWritten) {
      Write-CaptureResult @{ action = 'cancel' }
    }
  })
  $script:form.Add_Shown({
    $script:form.Refresh()
    $script:form.Activate()
    $script:form.Focus()
  })

  $script:form.ShowDialog() | Out-Null
} catch {
  Write-CaptureResult @{ action = 'error'; code = 'native-unavailable'; detail = $_.Exception.Message }
  exit 1
} finally {
  if ($null -ne $script:dimBrush) { $script:dimBrush.Dispose() }
  if ($null -ne $script:borderPen) { $script:borderPen.Dispose() }
  if ($null -ne $script:iconPen) { $script:iconPen.Dispose() }
  if ($null -ne $script:hintBrush) { $script:hintBrush.Dispose() }
  if ($null -ne $script:sizeFont) { $script:sizeFont.Dispose() }
  if ($null -ne $script:hintFont) { $script:hintFont.Dispose() }
  if ($null -ne $script:form) { $script:form.Dispose() }
  if ($null -ne $script:full) { $script:full.Dispose() }
}
