// Fasáda po modularizaci (vlna P): implementace v adminCopilot/, veřejné API beze změny.
import { AdminCopilotServicePart1 } from './adminCopilot/adminCopilotPart1';
export { CopilotStep, CopilotPlan } from './adminCopilot/adminCopilotCore';

export class AdminCopilotService extends AdminCopilotServicePart1 {}
