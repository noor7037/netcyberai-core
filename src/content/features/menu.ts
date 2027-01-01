import { familyFeatureDetails, schoolFeatureDetails } from './index';

// The breadcrumb's names for the feature pages, by path.
// A list of [path, name] pairs: it crosses from the server layout to the client breadcrumb as plain data.
export const featureNames = (): [string, string][] => [...schoolFeatureDetails, ...familyFeatureDetails].map((f) => [`/features/${f.slug}`, f.name]);
