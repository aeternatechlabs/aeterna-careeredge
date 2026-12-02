"use client";

import React, { useRef } from "react";
import { ArrowLeft, ArrowRight, Briefcase, Camera, GraduationCap, MapPin, Pencil } from "lucide-react";
import type {
  LinkedInBuilderData,
  ProfileSectionKey,
} from "@/components/linkedin/types";

interface LinkedInPreviewStepProps {
  data: LinkedInBuilderData;
  pictureUrl?: string | null;
  onChangePhoto: (photoDataUrl?: string) => void;
  onEditSection: (section: ProfileSectionKey) => void;
  onBack: () => void;
  onContinueToExport: () => void;
}

export function LinkedInPreviewStep({
  data,
  pictureUrl,
  onChangePhoto,
  onEditSection,
  onBack,
  onContinueToExport,
}: LinkedInPreviewStepProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const initials = (data.basic.name || "S").charAt(0).toUpperCase();
  const displayPhoto = data.basic.photoDataUrl || pictureUrl || null;

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChangePhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handlePhotoFile}
      />

      {/* Realistic LinkedIn Profile Card */}
      <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-[#e6d8cc] bg-white shadow-xs">
        {/* Clean Solid Maroon Cover Banner */}
        <div className="h-28 sm:h-32 bg-[#4c0915]" />

        <div className="px-5 sm:px-8 pb-6">
          {/* Avatar + Edit Header */}
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-3 -mt-12 mb-4">
            <div className="relative">
              {displayPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayPhoto}
                  alt={data.basic.name || "Profile"}
                  className="h-24 w-24 rounded-full border-4 border-white object-cover bg-white shadow-xs"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-[#7A0F1F] text-2xl font-bold text-white shadow-xs">
                  {initials}
                </div>
              )}

              <button
                type="button"
                aria-label="Upload profile photo"
                title="Upload profile photo"
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-[#e6d8cc] bg-white text-[#2B1B1B] shadow-xs hover:border-[#7A0F1F] hover:text-[#7A0F1F] cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {data.basic.photoDataUrl && (
                <button
                  type="button"
                  onClick={() => onChangePhoto(undefined)}
                  className="min-h-[38px] px-3 rounded-lg border border-[#d8c5b8] bg-white text-xs font-medium text-[#604B49] hover:text-rose-700 cursor-pointer"
                >
                  Remove photo
                </button>
              )}
              <button
                type="button"
                onClick={() => onEditSection("headline")}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-[#d8c5b8] bg-white text-xs font-semibold text-[#2B1B1B] hover:bg-[#f8efe7] cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit intro
              </button>
            </div>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-[#2B1B1B]">
            {data.basic.name || "Your Name"}
          </h2>
          <p className="mt-1 text-sm text-[#2B1B1B]">
            {data.headline.trim() || (
              <span className="text-[#604B49]">
                No headline added yet — click Edit intro to add one.
              </span>
            )}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#604B49]">
            {data.basic.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {data.basic.location}
              </span>
            )}
            <span>{data.basic.domain}</span>
          </div>
        </div>

        {/* About Section */}
        <div className="border-t border-[#efe4da] px-5 sm:px-8 py-5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#2B1B1B]">About</h3>
            <button
              type="button"
              onClick={() => onEditSection("about")}
              className="text-xs font-semibold text-[#7A0F1F] hover:underline cursor-pointer"
            >
              Edit About section
            </button>
          </div>
          <p className="text-sm text-[#2B1B1B] whitespace-pre-wrap leading-relaxed">
            {data.about.trim() || (
              <span className="text-[#604B49]">No About summary added yet.</span>
            )}
          </p>
        </div>

        {/* Experience Section */}
        <div className="border-t border-[#efe4da] px-5 sm:px-8 py-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#2B1B1B]">Experience</h3>
            <button
              type="button"
              onClick={() => onEditSection("experience")}
              className="text-xs font-semibold text-[#7A0F1F] hover:underline cursor-pointer"
            >
              Edit experience
            </button>
          </div>
          {data.experiences.length === 0 ? (
            <p className="text-xs text-[#604B49]">No experience entries added.</p>
          ) : (
            <div className="space-y-4">
              {data.experiences.map((exp) => (
                <div key={exp.id} className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f8efe7] text-[#7A0F1F]">
                    <Briefcase className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold text-[#2B1B1B]">
                      {exp.title || "Role"}
                    </p>
                    <p className="text-xs text-[#604B49]">
                      {exp.company}
                      {exp.duration ? ` • ${exp.duration}` : ""}
                    </p>
                    {exp.description && (
                      <p className="text-xs text-[#2B1B1B] whitespace-pre-wrap leading-relaxed pt-1">
                        {exp.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Education Section */}
        <div className="border-t border-[#efe4da] px-5 sm:px-8 py-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#2B1B1B]">Education</h3>
            <button
              type="button"
              onClick={() => onEditSection("education")}
              className="text-xs font-semibold text-[#7A0F1F] hover:underline cursor-pointer"
            >
              Edit education
            </button>
          </div>
          {data.educations.length === 0 ? (
            <p className="text-xs text-[#604B49]">No education entries added.</p>
          ) : (
            <div className="space-y-3">
              {data.educations.map((edu) => (
                <div key={edu.id} className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f8efe7] text-[#7A0F1F]">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#2B1B1B]">
                      {edu.institution || "Institution"}
                    </p>
                    <p className="text-xs text-[#604B49]">
                      {edu.degree}
                      {edu.year ? ` • ${edu.year}` : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Skills Section */}
        <div className="border-t border-[#efe4da] px-5 sm:px-8 py-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#2B1B1B]">Skills</h3>
            <button
              type="button"
              onClick={() => onEditSection("skills")}
              className="text-xs font-semibold text-[#7A0F1F] hover:underline cursor-pointer"
            >
              Edit skills
            </button>
          </div>
          {data.skills.length === 0 ? (
            <p className="text-xs text-[#604B49]">No skills added.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {data.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg border border-[#e6d8cc] bg-[#FFF8F0] px-3 py-1 text-xs font-medium text-[#2B1B1B]"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="mx-auto max-w-3xl flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-[#d8c5b8] bg-white text-xs font-semibold text-[#2B1B1B] hover:bg-[#f8efe7] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Improve
        </button>

        <button
          type="button"
          onClick={onContinueToExport}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#7A0F1F] hover:bg-[#4c0915] text-white text-sm font-semibold cursor-pointer"
        >
          <span>Continue to Save &amp; Copy</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
