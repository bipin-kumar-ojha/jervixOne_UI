export interface CompanyAddress {
  addressLine1?: string; addressLine2?: string; city?: string; state?: string;
  postalCode?: string; country?: string;
}

export interface CompanyLocation extends CompanyAddress {
  id: string; _id?: string; name: string; code?: string; phone?: string;
  email?: string; timezone?: string; isHeadOffice?: boolean; status?: string;
}

export interface CompanyProfileData {
  id: string; _id?: string; name: string; displayName?: string; legalName?: string;
  orgCode?: string; industry?: string; companySize?: string; foundedYear?: number | null;
  description?: string; businessEmail?: string; phone?: string; website?: string;
  linkedIn?: string; registrationNumber?: string; gstNumber?: string; panNumber?: string;
  legalStructure?: string; logoUrl?: string; coverImageUrl?: string;
  primaryColor?: string; darkColor?: string; lightColor?: string;
  plan?: string; subscriptionStatus?: string; subscriptionExpiresAt?: string;
  isVerified?: boolean; headOffice?: CompanyAddress | null; locations?: CompanyLocation[];
  createdAt?: string; updatedAt?: string;
}
