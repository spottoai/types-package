import {
  COMPANY_HIERARCHY_CLOUD_SUMMARY_MAX_COMPANY_IDS,
  type CompanyHierarchyCloudSummaryItem,
  type CompanyHierarchyCloudSummaryRequest,
  type CompanyHierarchyCloudSummaryResponse,
} from '../src/company/companyHierarchy';
import { ProviderName } from '../src/common/provider';

const request = { companyIds: ['company-a', 'company-b', 'company-c', 'company-d'] } satisfies CompanyHierarchyCloudSummaryRequest;

const response = {
  items: [
    { companyId: 'company-a', status: 'fulfilled', providers: ['azure', 'aws'] },
    { companyId: 'company-b', status: 'fulfilled', providers: [ProviderName.Azure] },
    { companyId: 'company-c', status: 'fulfilled', providers: [] },
    { companyId: 'company-d', status: 'forbidden' },
  ],
} satisfies CompanyHierarchyCloudSummaryResponse;

const maxCompanyIds: 500 = COMPANY_HIERARCHY_CLOUD_SUMMARY_MAX_COMPANY_IDS;

// @ts-expect-error A forbidden company carries no providers.
const forbiddenWithProviders: CompanyHierarchyCloudSummaryItem = { companyId: 'company-d', status: 'forbidden', providers: ['azure'] };

// @ts-expect-error Only Azure and AWS are reported.
const otherProvider: CompanyHierarchyCloudSummaryItem = { companyId: 'company-e', status: 'fulfilled', providers: ['gcp'] };

// @ts-expect-error A fulfilled company always says which providers it has, even when there are none.
const fulfilledWithoutProviders: CompanyHierarchyCloudSummaryItem = { companyId: 'company-f', status: 'fulfilled' };

void request;
void response;
void maxCompanyIds;
void forbiddenWithProviders;
void otherProvider;
void fulfilledWithoutProviders;
