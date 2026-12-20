import React, { useState } from 'react';
import { GraduationCap, ArrowRight } from 'lucide-react';
import { useLectureGap } from '../store/LectureGapContext';
import { HostelSelector } from './HostelSelector';
import type { HostelId } from '../types';

export const StudentOnboardingModal: React.FC = () => {
  const { currentRole, hasCompletedOnboarding, studentHostel, setStudentHostel, currentUser } =
    useLectureGap();
  const [picked, setPicked] = useState<HostelId | null>(studentHostel);

  if (currentRole !== 'student' || hasCompletedOnboarding) {
    return null;
  }

  const handleConfirm = () => {
    if (!picked) return;
    setStudentHostel(picked);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
      <div className="animate-modal-in w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[#FFF9F4] border border-orange-200 shadow-2xl p-4 sm:p-8 space-y-5 my-auto">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FC8019] text-white shrink-0 shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <span className="inline-flex items-center rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#E36B09]">
              VIT Bhopal University • Student Onboarding
            </span>
            <h2 className="font-display text-2xl font-extrabold text-[#202124] mt-1">
              Select Your Hostel Block
            </h2>
            <p className="text-xs sm:text-sm text-[#777777] mt-0.5">
              Hi {currentUser.name.split(' ')[0]}! Selecting your hostel is required so LectureGap can match you with nearby campus pickup points and hostel-wise batching.
            </p>
          </div>
        </div>

        <HostelSelector selectedHostel={picked} onSelect={setPicked} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-orange-100">
          <p className="text-xs text-[#777777]">
            {picked ? (
              <>
                Selected Hostel: <strong className="text-[#202124]">{picked}</strong> (can be changed later in Timetable / Profile)
              </>
            ) : (
              'Please select a hostel block above to continue.'
            )}
          </p>
          <button
            type="button"
            disabled={!picked}
            onClick={handleConfirm}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FC8019] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#E36B09] disabled:bg-slate-300 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            Continue to LectureGap
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
