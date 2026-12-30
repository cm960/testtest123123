import type { JobId } from "./jobs";
import type { Stage } from "./types";
import { baristaStages } from "./barista";
import { firefighterStages } from "./firefighter";
import { doctorStages } from "./doctor";
import { courierStages } from "./courier";
import { teacherStages } from "./teacher";
import { lawyerStages } from "./lawyer";
import { nurseStages } from "./nurse";
import { pharmacistStages } from "./pharmacist";
import { soldierStages } from "./soldier";
import { chefStages } from "./chef";
import { ceoStages } from "./ceo";
import { pilotStages } from "./pilot";
import { diplomatStages } from "./diplomat";
import { farmerStages } from "./farmer";
import { policeStages } from "./police";
import { taxAccountantStages } from "./tax-accountant";


/** 직업마다 하루 단계 목록. 새 직업은 jobs.ts와 여기에 등록한다. */
export const stagesOf: Record<JobId, Stage[]> = {
  barista: baristaStages,
  firefighter: firefighterStages,
  doctor: doctorStages,
  courier: courierStages,
  teacher: teacherStages,
  lawyer: lawyerStages,
  nurse: nurseStages,
  pharmacist: pharmacistStages,
  soldier: soldierStages,
  chef: chefStages,
  ceo: ceoStages,
  pilot: pilotStages,
  diplomat: diplomatStages,
  farmer: farmerStages,
  police: policeStages,
  "tax-accountant": taxAccountantStages,
};
