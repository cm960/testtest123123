import { Link, useParams } from "react-router";
import { jobById } from "../games/jobs";
import { useJournals } from "../games/store";
import JournalView from "../games/JournalView";
import { baristaStages } from "../games/barista";
import { firefighterStages } from "../games/firefighter";
import { doctorStages } from "../games/doctor";
import { courierStages } from "../games/courier";
import { teacherStages } from "../games/teacher";
import { lawyerStages } from "../games/lawyer";
import { nurseStages } from "../games/nurse";
import { pharmacistStages } from "../games/pharmacist";
import { soldierStages } from "../games/soldier";
import { chefStages } from "../games/chef";
import { ceoStages } from "../games/ceo";
import { pilotStages } from "../games/pilot";
import { diplomatStages } from "../games/diplomat";
import { farmerStages } from "../games/farmer";
import { policeStages } from "../games/police";

const stagesOf = {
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
};

export default function JournalPage() {
  const { id } = useParams();
  const job = jobById(id);
  const all = useJournals();
  const saved = job ? all[job.id] : undefined;

  return (
    <main className="min-h-dvh bg-[#DCEBFF] text-[#1B2559]" style={{ wordBreak: "keep-all" }}>
      <div className="mx-auto max-w-3xl px-4 pb-10 pt-4">
        <nav>
          <Link to="/" className="rounded-full px-3 py-2 font-semibold hover:bg-white/60 focus-visible:outline-3 focus-visible:outline-[#3A7BFF]">
            ‹ 직업 고르기
          </Link>
        </nav>
        {job && saved ? (
          <JournalView job={job} journal={saved.last} stages={stagesOf[job.id]} />
        ) : (
          <div className="mt-20 text-center">
            <p className="text-xl font-semibold">아직 이 직업의 퇴근 일지가 없어요.</p>
            {job && (
              <Link to={`/play/${job.id}`} className="mt-4 inline-block font-semibold text-[#3A7BFF] underline">
                {job.name}의 하루 시작하기
              </Link>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
