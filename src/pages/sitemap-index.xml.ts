import type { APIRoute } from 'astro';
import { WEB } from '../lib/sitemap';

/**
 * Rozcestnik sitemap. Nazev zustava stejny, protoze na nej odkazuje
 * public/robots.txt a je uz zapsany v Search Console, Bingu i u Seznamu.
 *
 * Deli se na dve casti zamerne: v Search Console pak jde u kazde zvlast
 * videt, kolik adres z ni je zaindexovanych.
 *   sitemap-prioritni.xml  kostra webu + nejlepsi hry (~7 tis.)
 *   sitemap-hry.xml        detaily vsech her (~22 tis.)
 */

const CASTI = ['sitemap-prioritni.xml', 'sitemap-hry.xml'];

export const GET: APIRoute = () => {
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...CASTI.map((c) => `<sitemap><loc>${WEB}/${c}</loc></sitemap>`),
    '</sitemapindex>',
  ].join('\n');
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
