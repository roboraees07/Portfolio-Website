import { SectionHeading } from '../components/SectionHeading'
import { ExperienceAccordion } from '../components/ExperienceAccordion'
import { Certifications } from './Certifications'
import { ShowMoreButton } from '../components/ShowMore'
import { useShowMore } from '../hooks/useShowMore'
import {
  professionalExperiences,
  volunteerExperiences,
} from '../data/experiences'

export function Experience() {
  const jobs = useShowMore(professionalExperiences, 4)
  const volunteer = useShowMore(volunteerExperiences, 3)

  return (
    <section id="experience" className="section-container py-16">
      <SectionHeading
        eyebrow="Career"
        title="Professional Experience"
        subtitle="Click any role to expand — full responsibilities, achievements, and learnings."
      />
      <div id={jobs.listId} className="relative">
        <div
          className="absolute left-[7px] top-2 bottom-2 w-px sm:left-[11px]"
          style={{ background: 'var(--border)' }}
        />
        {jobs.visible.map((job) => (
          <ExperienceAccordion key={job.id} entry={job} />
        ))}
      </div>
      <ShowMoreButton
        expanded={jobs.expanded}
        hiddenCount={jobs.hiddenCount}
        label="roles"
        listId={jobs.listId}
        onToggle={jobs.toggle}
      />

      <div className="mt-14">
        <SectionHeading
          eyebrow="Community"
          title="Volunteer & Leadership"
          subtitle="Student societies, Google Developer programs, STEM outreach, and creative media roles."
        />
        <div id={volunteer.listId} className="relative">
          <div
            className="absolute left-[7px] top-2 bottom-2 w-px sm:left-[11px]"
            style={{ background: 'var(--border)' }}
          />
          {volunteer.visible.map((job) => (
            <ExperienceAccordion key={job.id} entry={job} />
          ))}
        </div>
        <ShowMoreButton
          expanded={volunteer.expanded}
          hiddenCount={volunteer.hiddenCount}
          label="roles"
          listId={volunteer.listId}
          onToggle={volunteer.toggle}
        />
      </div>

      <Certifications />
    </section>
  )
}
