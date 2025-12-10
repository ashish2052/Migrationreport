$port = 8080
$root = $PSScriptRoot

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()

Write-Host "Server listening on http://localhost:$port/"
Write-Host "Press Ctrl+C to stop."

while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    $path = $root + $request.Url.LocalPath.Replace('/', '\')
    
    # Default to index.html
    if (Test-Path $path -PathType Container) {
        $path = Join-Path $path "index.html"
    }

    if (Test-Path $path -PathType Leaf) {
        try {
            $content = [System.IO.File]::ReadAllBytes($path)
            $response.ContentLength64 = $content.Length
            
            # Simple MIME Types
            $ext = [System.IO.Path]::GetExtension($path).ToLower()
            switch ($ext) {
                ".html" { $response.ContentType = "text/html" }
                ".css"  { $response.ContentType = "text/css" }
                ".js"   { $response.ContentType = "application/javascript" }
                ".jsx"  { $response.ContentType = "text/plain" }
                ".json" { $response.ContentType = "application/json" }
                ".png"  { $response.ContentType = "image/png" }
                ".jpg"  { $response.ContentType = "image/jpeg" }
                Default { $response.ContentType = "application/octet-stream" }
            }

            $response.OutputStream.Write($content, 0, $content.Length)
        }
        catch {
            $response.StatusCode = 500
        }
    }
    else {
        $response.StatusCode = 404
    }

    $response.Close()
}
