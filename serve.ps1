# Local preview server. Handles requests in parallel so big files (videos) don't block the page.
# Products, prices and categories come live from the Novinzo store, like /api/catalog.js does on Vercel.
# Categories need NOVINZO_STORE_KEY in .env.local (never commit that file).
# Checkout is only simulated here; real checkout runs on Vercel (see /api/checkout.js).
param([int]$Port = 8080, [string]$Store = '')

$root = $PSScriptRoot
$envFile = Join-Path $root '.env.local'
$config = @{}
if (Test-Path $envFile) {
	Get-Content $envFile | Where-Object { $_ -match '^\s*([A-Z_]+)\s*=\s*(.*)$' } | ForEach-Object { $config[$Matches[1]] = $Matches[2].Trim() }
}
if (-not $Store) { $Store = if ($config.NOVINZO_STORE_DOMAIN) { $config.NOVINZO_STORE_DOMAIN } else { 'synthical.mynovinzo.com' } }
$Store = ($Store -replace '^https?://', '').TrimEnd('/')
$StoreKey = "$($config.NOVINZO_STORE_KEY)"

$handler = {
	param($ctx, $root, $Store, $StoreKey)
	$types = @{
		'.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'application/javascript; charset=utf-8'
		'.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.gif' = 'image/gif'; '.webp' = 'image/webp'
		'.svg' = 'image/svg+xml'; '.ico' = 'image/x-icon'; '.mp4' = 'video/mp4'; '.webm' = 'video/webm'
		'.woff' = 'font/woff'; '.woff2' = 'font/woff2'; '.ttf' = 'font/ttf'; '.json' = 'application/json'
	}
	$res = $ctx.Response
	$sendJson = {
		param($obj, $code)
		$res.StatusCode = $code
		$res.ContentType = 'application/json; charset=utf-8'
		$res.Headers.Add('Cache-Control', 'no-store')
		$bytes = [Text.Encoding]::UTF8.GetBytes(($obj | ConvertTo-Json -Depth 10 -Compress))
		$res.OutputStream.Write($bytes, 0, $bytes.Length)
	}
	try {
		$path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')

		if ($path -eq 'api/catalog') {
			$getJson = {
				param($url, $method, $body, $key)
				$args2 = @{ UseBasicParsing = $true; Uri = $url; TimeoutSec = 20; Method = $(if ($method) { $method } else { 'Get' }) }
				if ($body) { $args2.Body = $body; $args2.ContentType = 'application/json' }
				if ($key) { $args2.Headers = @{ Authorization = "Bearer $key" } }
				$r = Invoke-WebRequest @args2
				[Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()) | ConvertFrom-Json
			}
			try {
				$details = @()
				$list = & $getJson "https://$Store/api/products?page=1&pageSize=100"
				foreach ($item in @($list.items)) { $details += & $getJson "https://$Store/api/products/$($item.urlSlug)" }

				$byProduct = @{}
				$cats = @()
				if ($StoreKey -and $details.Count) {
					try {
						$base = 'https://dashboard.novinzo.com/api/plugins/categories/admin'
						foreach ($c in @(& $getJson "$base/list" 'Post' '{}' $StoreKey)) {
							if ($c.category) { $cats += [ordered]@{ slug = $c.category.slug; name = $c.category.name; description = "$($c.category.description)" } }
						}
						$ids = ConvertTo-Json -Compress -InputObject @($details | ForEach-Object { $_.id })
						foreach ($pair in @(& $getJson "$base/core/products/data" 'Post' $ids $StoreKey)) {
							if ($pair[1]) { $byProduct[$pair[0]] = [ordered]@{ slug = $pair[1].slug; name = $pair[1].name } }
						}
					} catch { }
				}

				$products = @($details | ForEach-Object {
					$p = $_
					[ordered]@{
						id = $p.id; slug = $p.urlSlug; name = "$($p.name)".Trim(); description = "$($p.description)"; category = $byProduct[$p.id]
						images = @($p.images | Sort-Object position | ForEach-Object { $_.url })
						variants = @($p.variants | Sort-Object sortIndex | ForEach-Object {
							[ordered]@{ id = $_.id; name = "$($_.name)".Trim(); description = "$($_.description)"; price = [double]$_.unitPrice.amountMinorUnits / 100; availability = $_.availability }
						})
					}
				})
				& $sendJson ([ordered]@{ products = $products; categories = $cats }) 200
			} catch {
				& $sendJson ([ordered]@{ error = "Could not reach Novinzo store '$Store'." }) 502
			}
		} elseif ($path -eq 'api/checkout') {
			# Real Novinzo prepared checkout. Return links must be https, so locally buyers land back on the Novinzo store.
			try {
				if (-not $StoreKey) { throw 'NOVINZO_STORE_KEY is missing from .env.local' }
				$reader = New-Object IO.StreamReader($ctx.Request.InputStream, [Text.Encoding]::UTF8)
				$cart = $reader.ReadToEnd() | ConvertFrom-Json
				$items = @($cart.items | Where-Object { $_.variantId -match '^[0-9a-fA-F-]{36}$' } | ForEach-Object { [ordered]@{ variantId = $_.variantId; quantity = [int]$_.quantity } })
				if (-not $items.Count) { & $sendJson ([ordered]@{ error = 'Your cart is empty.' }) 400; return }
				$storeInfo = Invoke-WebRequest -UseBasicParsing "https://$Store/api/store" -TimeoutSec 20
				$storeId = ([Text.Encoding]::UTF8.GetString($storeInfo.RawContentStream.ToArray()) | ConvertFrom-Json).id
				$request = [ordered]@{ _tag = 'Request'; id = '1'; tag = 'PreparedCheckoutCreate'; headers = @(); payload = [ordered]@{
					items = $items; attributes = @{}; successUrl = "https://$Store/?checkout=success"; cancelUrl = "https://$Store/?checkout=cancelled" } }
				$r = Invoke-WebRequest -UseBasicParsing -Method Post -Uri 'https://dashboard.novinzo.com/api/rpc' -TimeoutSec 30 `
					-Headers @{ Authorization = "Bearer $StoreKey"; 'x-store-id' = $storeId } -ContentType 'application/ndjson' `
					-Body ((ConvertTo-Json -InputObject $request -Depth 8 -Compress) + "`n")
				$answer = [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()).Trim().Split("`n")[0] | ConvertFrom-Json
				if ($answer.exit._tag -eq 'Success' -and $answer.exit.value.url) {
					& $sendJson ([ordered]@{ url = $answer.exit.value.url }) 200
				} else {
					Write-Host "Novinzo checkout failed: $($answer | ConvertTo-Json -Depth 8 -Compress)"
					& $sendJson ([ordered]@{ error = 'Checkout is unavailable right now.' }) 502
				}
			} catch {
				Write-Host "Novinzo checkout error: $_"
				& $sendJson ([ordered]@{ error = 'Checkout is unavailable right now.' }) 502
			}
		} else {
			if ($path -eq '' -or $path.EndsWith('/')) { $path += 'index.html' }
			$file = [IO.Path]::GetFullPath((Join-Path $root $path))
			$private = $path -match '(^|/)\.' -or $path -match '^api/' -or $path -match '\.ps1$'
			if ($private -or -not $file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $file -PathType Leaf)) {
				$res.StatusCode = 404
				$bytes = [Text.Encoding]::UTF8.GetBytes('404 Not Found')
				$res.OutputStream.Write($bytes, 0, $bytes.Length)
			} else {
				$ext = [IO.Path]::GetExtension($file).ToLower()
				$res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
				$res.Headers.Add('Cache-Control', 'no-cache')
				$stream = [IO.File]::Open($file, 'Open', 'Read', 'ReadWrite')
				$res.ContentLength64 = $stream.Length
				$stream.CopyTo($res.OutputStream)
				$stream.Close()
			}
		}
	} catch { } finally { try { $res.Close() } catch { } }
}

$pool = [runspacefactory]::CreateRunspacePool(1, 16)
$pool.Open()

$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Synthical site running at http://localhost:$Port/  (products from $Store, Ctrl+C to stop)"
if (-not $StoreKey) { Write-Host "No NOVINZO_STORE_KEY in .env.local, so categories are skipped." }

try {
	while ($listener.IsListening) {
		$ctx = $listener.GetContext()
		$ps = [powershell]::Create()
		$ps.RunspacePool = $pool
		[void]$ps.AddScript($handler).AddArgument($ctx).AddArgument($root).AddArgument($Store).AddArgument($StoreKey)
		[void]$ps.BeginInvoke()
	}
} finally { $listener.Stop(); $pool.Close() }
