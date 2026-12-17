#!/usr/bin/env python3
"""Check the live sitemap and its pages. Run with Python 3, no dependencies."""
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

SITE = "https://ringandbooked.com"
# Cloudflare Pages rejects urllib's default User-Agent with error 1010.
# Identify this application as recommended by Cloudflare's error 1010 docs.
HEADERS = {
    "User-Agent": f"RingAndBookedSiteAudit/1.0 (+{SITE}/)",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
}


class PageMetadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals = []
        self.h1_count = 0
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "h1":
            self.h1_count += 1
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "meta" and attrs.get("name", "").lower() in ("robots", "googlebot"):
            self.noindex |= "noindex" in attrs.get("content", "").lower()


def fetch(url):
    try:
        with urlopen(Request(url, headers=HEADERS), timeout=20) as response:
            body = response.read().decode("utf-8")
            return response.status, response.geturl(), response.headers, body
    except HTTPError as error:
        body = error.read().decode("utf-8", errors="replace")
        detail = f"HTTP {error.code}"
        if "error code: 1010" in body:
            detail += " (Cloudflare Browser Integrity Check)"
        raise RuntimeError(detail) from error


def main():
    _, _, _, sitemap = fetch(f"{SITE}/sitemap.xml")
    urls = [element.text for element in ET.fromstring(sitemap).iter(
        "{http://www.sitemaps.org/schemas/sitemap/0.9}loc"
    )]
    if not urls:
        raise RuntimeError("Sitemap contains no page URLs")
    failures = 0
    for url in urls:
        try:
            if not url or not url.startswith(f"{SITE}/"):
                raise RuntimeError(f"Unexpected sitemap URL {url!r}")
            status, final_url, headers, body = fetch(url)
            page = PageMetadata()
            page.feed(body)
            issues = []
            if status != 200:
                issues.append(f"HTTP {status}")
            if "text/html" not in headers.get("Content-Type", ""):
                issues.append("Expected HTML")
            if final_url != url:
                issues.append(f"Redirects to {final_url}")
            if page.canonicals != [url]:
                issues.append("Missing or mismatched canonical")
            if page.h1_count != 1:
                issues.append(f"Expected one H1, found {page.h1_count}")
            if page.noindex or "noindex" in headers.get("X-Robots-Tag", "").lower():
                issues.append("Page has noindex")
            if issues:
                raise RuntimeError(", ".join(issues))
            print(f"PASS 200 {url}")
        except (RuntimeError, URLError, TimeoutError, UnicodeError) as error:
            failures += 1
            print(f"FAIL {url} - {error}")
    print(f"{len(urls) - failures}/{len(urls)} pages passed")
    return int(failures > 0)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (RuntimeError, URLError, TimeoutError, UnicodeError, ET.ParseError) as error:
        print(f"FAIL sitemap - {error}", file=sys.stderr)
        sys.exit(1)
