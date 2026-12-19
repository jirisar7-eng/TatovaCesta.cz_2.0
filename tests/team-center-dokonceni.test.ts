import { readFileSync } from 'fs';
import assert from 'assert';
const read = (p: string) => readFileSync(p, 'utf8');
const routes = read('src/routes/teamRoutes.ts');
const hook = read('src/components/team/dashboard/useTeamCenterDashboard.ts');
const header = read('src/components/team/dashboard/DashboardHeader.tsx');
const volunteers = read('src/components/team/dashboard/VolunteersTab.tsx');
const knowledge = read('src/components/team/dashboard/KnowledgeTab.tsx');
const moderation = read('src/components/team/dashboard/ModerationTab.tsx');
const types = read('src/components/team/dashboard/types.ts');

// Autor a majitel, ne pracovník
assert(types.includes("SUPER_ADMIN_OWNER: 'Autor a majitel'"));
assert(header.includes('Autor a majitel projektu'));
assert(!header.includes('Přihlášený pracovník'));
assert(volunteers.includes('Tým projektu') && volunteers.includes('teamRoleLabel'));
assert(routes.includes("'SUPER_ADMIN_OWNER'") && routes.includes('TEAM_ROLES'));
// Moderace kompletní
assert(routes.includes("'/moderation/pending'") && routes.includes("team.moderation.subjects") && routes.includes("team.moderation.reviews"));
assert(routes.includes('Vlastní návrh nemůžete schválit'));
assert(moderation.includes('Moderace registru') && moderation.includes('Schválit') && moderation.includes('Zamítnout'));
assert(header.includes("setActiveTab('moderation')"));
// Znalostní báze CRUD v UI i API
assert(routes.includes("router.delete('/knowledge/:id'"));
assert(knowledge.includes('Přidat metodiku') && knowledge.includes('deleteKnowledge'));
// Bezpečnost tiketů
assert(routes.includes('Řešitelem může být jen aktivní člen týmu'));
assert(routes.includes("userHasPermission(req.user!.id, 'team.tickets.close')"));
assert(routes.includes('Uzavřený tiket nelze převzít'));
assert(routes.includes('prisma.review.count') && !routes.includes('prisma.hodnoceni'));
// Chyby se nepolykají, majitel je koordinátor
assert(hook.includes('loadError') && hook.includes('SUPER_ADMIN_OWNER'));
assert(!hook.includes('console.warn'));
console.log('team-center-dokonceni: PASS');
