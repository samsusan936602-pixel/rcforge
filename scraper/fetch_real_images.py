#!/usr/bin/env python3
"""
Fetch REAL unique product images for each RCForge product.
Strategy: Amazon image CDN + multiple fallback sources.
No sharing. No AI-generated. Delete products without real images.
"""
import json, os, re, time, urllib.request, urllib.parse, hashlib, ssl

BASE_DIR = r'E:\web\web23'
IMG_DIR = os.path.join(BASE_DIR, 'assets', 'images', 'products')
DATA_PATH = os.path.join(BASE_DIR, 'data', 'products.json')
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
}

def fetch_url(url, timeout=15):
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            return resp.read()
    except:
        return None

def download_image(url, filepath, timeout=15):
    try:
        req = urllib.request.Request(url, headers={
            'User-Agent': HEADERS['User-Agent'],
            'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
        })
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            data = resp.read()
            if len(data) < 3000:
                return False
            # Verify it's a real image
            if data[:4] in (b'\xff\xd8\xff\xe0', b'\xff\xd8\xff\xe1', b'\xff\xd8\xff\xdb'):
                pass  # JPEG
            elif data[:8] == b'\x89PNG\r\n\x1a\n':
                pass  # PNG
            elif data[:4] == b'RIFF' and data[8:12] == b'WEBP':
                pass  # WebP
            elif data[:6] in (b'GIF89a', b'GIF87a'):
                pass  # GIF
            else:
                return False
            with open(filepath, 'wb') as f:
                f.write(data)
            return True
    except:
        return False

def search_amazon_images(query, count=5):
    """Search Amazon for product images."""
    q = urllib.parse.quote(query)
    url = f'https://www.amazon.com/s?k={q}&i=toys-and-games'
    html = fetch_url(url)
    if not html:
        return []
    html = html.decode('utf-8', errors='ignore')
    # Amazon image URLs
    urls = re.findall(r'"hiRes":"(https://[^"]+)"', html)
    if not urls:
        urls = re.findall(r'"large":"(https://[^"]+)"', html)
    if not urls:
        urls = re.findall(r'https://m\.media-amazon\.com/images/I/[^\"]+\.jpg', html)
    return list(dict.fromkeys(urls))[:count]

def search_bing_images(query, count=8):
    """Search Bing Images."""
    q = urllib.parse.quote(query)
    url = f'https://www.bing.com/images/search?q={q}&form=HDRSC2&first=1'
    html = fetch_url(url)
    if not html:
        return []
    html = html.decode('utf-8', errors='ignore')
    urls = re.findall(r'murl&quot;:&quot;(https?://[^&]+)&quot;', html)
    if not urls:
        urls = re.findall(r'"murl":"(https?://[^"]+)"', html)
    cleaned = []
    for u in urls:
        u = u.replace('\\/', '/').replace('%2F', '/')
        lower = u.lower()
        if any(ext in lower for ext in ['.jpg', '.jpeg', '.png', '.webp']):
            cleaned.append(u)
    return list(dict.fromkeys(cleaned))[:count]

def search_walmart_images(query, count=5):
    """Search Walmart for product images."""
    q = urllib.parse.quote(query)
    url = f'https://www.walmart.com/search?q={q}'
    html = fetch_url(url)
    if not html:
        return []
    html = html.decode('utf-8', errors='ignore')
    urls = re.findall(r'https://i5\.walmartimages\.com/asr/[^\"]+', html)
    return list(dict.fromkeys(urls))[:count]

def get_image_for_product(product):
    """Try multiple sources to find a real product image."""
    name = product['name']
    cat = product.get('category', '')
    
    # Build search queries
    queries = [
        f'{name}',
        f'{name} RC hobby',
        f'{name} {cat.lower()}',
        name.replace('RC ', '').replace(' (Large)', '').replace(' (Medium)', '').replace(' (Small)', ''),
    ]
    
    for query in queries:
        # Try Amazon first (real product photos)
        for img_url in search_amazon_images(query, 3):
            yield img_url, f'Amazon[{query}]'
        
        # Try Bing Images
        for img_url in search_bing_images(query, 5):
            yield img_url, f'Bing[{query}]'
        
        # Try Walmart
        for img_url in search_walmart_images(query, 3):
            yield img_url, f'Walmart[{query}]'

def main():
    with open(DATA_PATH, 'r', encoding='utf-8') as f:
        products = json.load(f)
    
    print(f'Starting image fetch for {len(products)} products')
    print('=' * 60)
    
    # Clean old shared images
    old_files = set(os.listdir(IMG_DIR))
    # Keep placeholder.svg, delete old rcf_*.jpg
    for f in old_files:
        if f.startswith('rcf_') and f.endswith('.jpg'):
            os.remove(os.path.join(IMG_DIR, f))
    print(f'Cleaned old shared images')
    
    used_files = set(['placeholder.svg'])
    downloaded = {}  # pid -> path
    failed = []
    
    for i, product in enumerate(products):
        pid = product['id']
        name = product['name']
        print(f'\n[{i+1}/{len(products)}] {pid}: {name}')
        
        filename = f'rcf_{pid.replace("-","_")}.jpg'
        filepath = os.path.join(IMG_DIR, filename)
        
        success = False
        for img_url, source in get_image_for_product(product):
            print(f'  {source}: {img_url[:80]}...')
            if download_image(img_url, filepath):
                rel_path = f'/assets/images/products/{filename}'
                downloaded[pid] = rel_path
                used_files.add(filename)
                print(f'  SUCCESS -> {filename} ({os.path.getsize(filepath)//1024}KB)')
                success = True
                break
            time.sleep(0.3)
        
        if not success:
            print(f'  FAILED - will delete product')
            failed.append(pid)
        
        time.sleep(0.5)
    
    # Update products
    print('\n' + '=' * 60)
    print(f'RESULTS:')
    print(f'  Total: {len(products)}')
    print(f'  Downloaded: {len(downloaded)}')
    print(f'  Failed: {len(failed)}')
    
    if failed:
        print(f'\nProducts to delete:')
        for pid in failed:
            pname = next((p['name'] for p in products if p['id'] == pid), pid)
            print(f'  {pid}: {pname}')
    
    updated = []
    for p in products:
        if p['id'] in failed:
            continue
        if p['id'] in downloaded:
            p['images'] = [downloaded[p['id']]]
        updated.append(p)
    
    with open(DATA_PATH, 'w', encoding='utf-8') as f:
        json.dump(updated, f, indent=2, ensure_ascii=False)
    
    # Verify
    all_imgs = [img for p in updated for img in p['images']]
    unique = set(all_imgs)
    print(f'\nFinal: {len(updated)} products, {len(unique)} unique images')
    print(f'All unique: {len(all_imgs) == len(unique)}')
    
    cats = {}
    for p in updated:
        cats[p['categorySlug']] = cats.get(p['categorySlug'], 0) + 1
    print(f'Categories:')
    for c, n in sorted(cats.items()):
        print(f'  {c}: {n}')

if __name__ == '__main__':
    main()
