/* Internal destinations for the site's custom inquiry and registration pages. */

export interface FormConfig {
  freeWorkshopRegistration: string;
  paidWorkshopEnrollment: string;
  internshipApplication: string;
  jobEngineeringApplication: string;
  generalContact: string;
}

export const formsConfig: FormConfig = {
  freeWorkshopRegistration: '/academy/register',
  paidWorkshopEnrollment: '/academy/register',
  internshipApplication: '/contact',
  jobEngineeringApplication: '/contact',
  generalContact: '/contact',
} as const;

export type FormKey = keyof FormConfig;
