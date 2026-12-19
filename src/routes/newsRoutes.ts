import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { canSeeUnpublished } from '../utils/publishedVisibility';

const router = Router();


router.get('/', async (req, res) => {
  try {
    const [news, articles] = await Promise.all([
      prisma.newsItem.findMany({
        where: { published: true },
        orderBy: { date: 'desc' }
      }),
      prisma.article.findMany({
        where: { published: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }).catch(() => []),
    ]);
    // Novinky z úvodu (publikované články) patří i do seznamu /novinky,
    // jinak se oba přehledy rozcházejí. Duplicity podle titulku sloučíme.
    const seen = new Set(news.map((n: any) => String(n.title).trim().toLowerCase()));
    const categoryOf = (name: string) => {
      const n = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      if (n.includes('judikatur')) return 'judikatura';
      if (n.includes('legislativ') || n.includes('zakon')) return 'legislativa';
      if (n.includes('studi') || n.includes('vyzkum')) return 'studie';
      return 'projekt';
    };
    const fromArticles = articles
      .filter((a: any) => !seen.has(String(a.title).trim().toLowerCase()))
      .map((a: any) => ({
        id: `article-${a.id}`,
        title: a.title,
        summary: a.summary,
        date: a.createdAt,
        category: categoryOf(a.categoryName || ''),
        source: 'Táta má právo',
        url: `/clanky/${a.slug}`,
        tags: [],
        published: true,
      }));
    const merged = [...news, ...fromArticles]
      .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
    res.json(merged);
  } catch (error) {
    console.error('Error fetching news:', error);
    res.status(500).json({ error: 'Failed to fetch news' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const newsItem = await prisma.newsItem.findUnique({
      where: { id: req.params.id }
    });
    if (!newsItem || (newsItem.published === false && !canSeeUnpublished((req as any).user))) {
      return res.status(404).json({ error: 'News not found' });
    }
    res.json(newsItem);
  } catch (error) {
    console.error('Error fetching news detail:', error);
    res.status(500).json({ error: 'Failed to fetch news detail' });
  }
});

export default router;
