/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type AskGlificFeedbackInput = {
  content?: string | null | undefined;
  messageId: string;
  rating?: string | null | undefined;
};

export type AskGlificInput = {
  conversationId?: string | null | undefined;
  pageUrl?: string | null | undefined;
  query: string;
  requestId?: string | null | undefined;
};

/** Filtering options for Assistants */
export type AssistantFilter = {
  /** Match the name */
  name?: string | null | undefined;
  /** Match the name or assistant display ID */
  nameOrAssistantId?: string | null | undefined;
};

export type AssistantInput = {
  description?: string | null | undefined;
  effort?: string | null | undefined;
  inputGuardrails?: unknown;
  instructions?: string | null | undefined;
  knowledgeBaseVersionId?: string | null | undefined;
  model?: string | null | undefined;
  name?: string | null | undefined;
  outputGuardrails?: unknown;
  settings?: unknown;
  temperature?: number | null | undefined;
};

/** Filtering options for contacts */
export type ContactFilter = {
  /** Match the bsp provider status */
  bspStatus?: ContactProviderStatusEnum | null | undefined;
  /** a static date range input field which will apply on updated at column. */
  dateRange?: DateRangeInput | null | undefined;
  /** Exclude contacts with in these groups */
  excludeGroups?: Array<string | number | null | undefined> | null | undefined;
  /** Exclude contacts with in these wa_groups */
  excludeWaGroups?: Array<string | number | null | undefined> | null | undefined;
  /** Include contacts with in these groups */
  includeGroups?: Array<string | number | null | undefined> | null | undefined;
  /** Include contacts with these tags */
  includeTags?: Array<string | number | null | undefined> | null | undefined;
  /** Include contacts with in these wa_groups */
  includeWaGroups?: Array<string | number | null | undefined> | null | undefined;
  /** Match the name */
  name?: string | null | undefined;
  /** Match the phone */
  phone?: string | null | undefined;
  /** Match the status */
  status?: ContactStatusEnum | null | undefined;
  /** Match the name or phone, or the start of a web username (never for a staff user) */
  term?: string | null | undefined;
};

/** The Contact Provider Status enum */
export type ContactProviderStatusEnum =
  | 'HSM'
  | 'NONE'
  | 'SESSION'
  | 'SESSION_AND_HSM';

/** The Contact Status enum */
export type ContactStatusEnum =
  | 'BLOCKED'
  | 'FAILED'
  | 'INVALID'
  | 'PROCESSING'
  | 'VALID';

export type CredentialInput = {
  isActive?: boolean | null | undefined;
  keys?: unknown;
  secrets?: unknown;
  shortcode?: string | null | undefined;
};

export type CurrentUserInput = {
  email?: string | null | undefined;
  languageId?: string | number | null | undefined;
  name?: string | null | undefined;
  otp?: string | null | undefined;
  password?: string | null | undefined;
};

/** A generic date range filter where from and to both are inclusive */
export type DateRangeInput = {
  /** column name where we apply the date range. Default is inserted_at. */
  column?: string | null | undefined;
  /** Start date for the filter */
  from?: string | null | undefined;
  /** End date for the filter */
  to?: string | null | undefined;
};

export type EnabledDayInput = {
  enabled: boolean;
  id: number;
};

/** Filtering options for flows */
export type FlowFilter = {
  /** Match the channel the flow runs on */
  channel?: MessageChannelEnum | null | undefined;
  /** Match the is_active flag of flow */
  isActive?: boolean | null | undefined;
  /** Match the is_background flag of flow */
  isBackground?: boolean | null | undefined;
  /** Match the is_pinned flag of flow */
  isPinned?: boolean | null | undefined;
  /** Match the is_template flag of flow */
  isTemplate?: boolean | null | undefined;
  /** Match the keyword */
  keyword?: string | null | undefined;
  /** Match the name */
  name?: string | null | undefined;
  /** Match the name or keyword or tags */
  nameOrKeywordOrTags?: string | null | undefined;
  /** Match the status of flow revision */
  status?: string | null | undefined;
  /** Match the tag_ids */
  tagIds?: Array<number | null | undefined> | null | undefined;
  /** Match the uuid */
  uuid?: unknown;
};

/** The Interactive Message Types enum */
export type InteractiveMessageTypeEnum =
  | 'LIST'
  | 'LOCATION_REQUEST_MESSAGE'
  | 'QUICK_REPLY';

/** Filtering options for interactives */
export type InteractiveTemplateFilter = {
  /** Match the label */
  label?: string | null | undefined;
  /** Match a language */
  language?: string | null | undefined;
  /** Match a language id */
  languageId?: number | null | undefined;
  /** Match a send interactive title field */
  sendWithTitle?: boolean | null | undefined;
  /** Match the tag_ids */
  tagIds?: Array<number | null | undefined> | null | undefined;
  /** Match term with label and associated tag of template */
  term?: string | null | undefined;
  /** Match the type of interactive */
  type?: InteractiveMessageTypeEnum | null | undefined;
};

export type InteractiveTemplateInput = {
  interactiveContent?: unknown;
  label?: string | null | undefined;
  languageId?: string | number | null | undefined;
  sendWithTitle?: boolean | null | undefined;
  tagId?: string | number | null | undefined;
  translations?: unknown;
  type?: InteractiveMessageTypeEnum | null | undefined;
};

/** The Message Channel enum */
export type MessageChannelEnum =
  | 'WEB'
  | 'WHATSAPP';

/** Lets collapse sort order, limit and offset into its own little groups */
export type Opts = {
  limit?: number | null | undefined;
  offset?: number | null | undefined;
  order?: SortOrder | null | undefined;
  orderWith?: string | null | undefined;
};

export type OrganizationInput = {
  activeLanguageIds?: Array<string | number | null | undefined> | null | undefined;
  bspId?: string | number | null | undefined;
  contactId?: string | number | null | undefined;
  defaultLanguageId?: string | number | null | undefined;
  email?: string | null | undefined;
  fields?: unknown;
  isActive?: boolean | null | undefined;
  lastCommunicationAt?: string | null | undefined;
  name?: string | null | undefined;
  newcontactFlowId?: string | number | null | undefined;
  optinFlowId?: string | number | null | undefined;
  outOfOffice?: OutOfOfficeInput | null | undefined;
  phone?: string | null | undefined;
  regxFlow?: RegxFlowInput | null | undefined;
  sessionLimit?: number | null | undefined;
  setting?: SettingInput | null | undefined;
  shortcode?: string | null | undefined;
  signaturePhrase?: string | null | undefined;
  status?: OrganizationStatusEnum | null | undefined;
  timezone?: string | null | undefined;
};

/** The Organization Status enum */
export type OrganizationStatusEnum =
  | 'ACTIVE'
  | 'APPROVED'
  | 'FORCED_SUSPENSION'
  | 'INACTIVE'
  | 'READY_TO_DELETE'
  | 'SUSPENDED';

export type OutOfOfficeInput = {
  defaultFlowId?: string | number | null | undefined;
  enabled?: boolean | null | undefined;
  enabledDays?: Array<EnabledDayInput | null | undefined> | null | undefined;
  endTime?: string | null | undefined;
  flowId?: string | number | null | undefined;
  startTime?: string | null | undefined;
};

/** Input object for prompt generation — the 9-question NGO answers */
export type PromptGeneratorInput = {
  /** Target audience */
  audience?: string | null | undefined;
  /** Escalation path (e.g. how to reach a human agent) */
  escalation?: string | null | undefined;
  /** Exact fallback message when the chatbot cannot answer */
  fallback?: string | null | undefined;
  /** Response format guidelines */
  format?: string | null | undefined;
  /** Language policy (e.g. Hindi and English) */
  language?: string | null | undefined;
  /** Organization or chatbot name */
  name?: string | null | undefined;
  /** Off-limits topics the chatbot must avoid */
  offLimits?: string | null | undefined;
  /** Purpose or mission of the chatbot */
  purpose?: string | null | undefined;
  /** Desired tone (e.g. friendly, professional) */
  tone?: string | null | undefined;
};

/** Filtering options for providers */
export type ProviderFilter = {
  /** Match the name */
  name?: string | null | undefined;
  /** Match the shortcode of provider */
  shortcode?: string | null | undefined;
};

export type RegxFlowInput = {
  flowId?: string | number | null | undefined;
  regx?: string | null | undefined;
  regxOpt?: string | null | undefined;
};

export type SettingInput = {
  criticalBalanceThreshold?: string | null | undefined;
  lowBalanceThreshold?: string | null | undefined;
  reportFrequency?: string | null | undefined;
  runFlowEachTime?: boolean | null | undefined;
  sendWarningMail?: boolean | null | undefined;
};

/** Enum for ordering results */
export type SortOrder =
  | 'ASC'
  | 'DESC';

/** Filtering options for users */
export type UserFilter = {
  /** Match the name */
  name?: string | null | undefined;
  /** Match the phone */
  phone?: string | null | undefined;
};

export type UserInput = {
  addRoleIds?: Array<string | number | null | undefined> | null | undefined;
  deleteRoleIds?: Array<string | number | null | undefined> | null | undefined;
  email?: string | null | undefined;
  groupIds?: Array<string | number | null | undefined> | null | undefined;
  isRestricted?: boolean | null | undefined;
  languageId?: string | number | null | undefined;
  name?: string | null | undefined;
  roles?: Array<unknown> | null | undefined;
};

export type MyAccountQueryVariables = Exact<{ [key: string]: never; }>;


export type MyAccountQuery = { currentUser: { user: { id: string | null, name: string | null, phone: string | null, email: string | null } | null } | null };

export type UpdatePasswordMutationVariables = Exact<{
  input: CurrentUserInput;
}>;


export type UpdatePasswordMutation = { updateCurrentUser: { user: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type AssistantsQueryVariables = Exact<{
  filter?: AssistantFilter | null | undefined;
  opts?: Opts | null | undefined;
}>;


export type AssistantsQuery = { countAssistants: number | null, assistants: Array<{ id: string | null, assistantDisplayId: string | null, name: string | null, liveVersionLabel: string | null, activeConfigVersionId: string | null, lastEvaluationSummary: unknown, updatedAt: string | null } | null> | null };

export type AssistantQueryVariables = Exact<{
  id: string | number;
}>;


export type AssistantQuery = { assistant: { assistant: { id: string | null, assistantDisplayId: string | null, name: string | null, model: string | null, instructions: string | null, temperature: number | null, effort: string | null, cloneStatus: string | null, vectorStore: { id: string | null, knowledgeBaseVersionId: string | null, files: Array<{ id: string | null, name: string | null, fileSize: number | null } | null> | null } | null } | null } | null };

export type AssistantVersionsQueryVariables = Exact<{
  assistantId: string | number;
}>;


export type AssistantVersionsQuery = { assistantVersions: Array<{ id: string | null, majorVersion: number | null, minorVersion: number | null, versionLabel: string | null, model: string | null, prompt: string | null, settings: unknown, inputGuardrails: unknown, outputGuardrails: unknown, status: string | null, isLive: boolean | null, deprecatedAt: string | null, insertedAt: string | null, updatedAt: string | null, vectorStore: { id: string | null, knowledgeBaseVersionId: string | null, files: Array<{ id: string | null, name: string | null, fileSize: number | null } | null> | null } | null } | null> | null };

export type AssistantModelsQueryVariables = Exact<{ [key: string]: never; }>;


export type AssistantModelsQuery = { kaapiModels: Array<{ modelName: string | null, completionType: Array<string | null> | null, config: unknown, badge: string | null, category: string | null } | null> | null };

export type CreateAssistantMutationVariables = Exact<{
  input?: AssistantInput | null | undefined;
}>;


export type CreateAssistantMutation = { createAssistant: { assistant: { id: string | null } | null, errors: Array<{ message: string } | null> | null } | null };

export type UpdateAssistantMutationVariables = Exact<{
  id: string | number;
  input?: AssistantInput | null | undefined;
}>;


export type UpdateAssistantMutation = { updateAssistant: { errors: Array<{ message: string } | null> | null } | null };

export type CloneAssistantMutationVariables = Exact<{
  id: string | number;
  versionId?: string | number | null | undefined;
}>;


export type CloneAssistantMutation = { cloneAssistant: { message: string | null, errors: Array<{ message: string } | null> | null } | null };

export type DeleteAssistantMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteAssistantMutation = { deleteAssistant: { errors: Array<{ message: string } | null> | null } | null };

export type SetLiveVersionMutationVariables = Exact<{
  assistantId: string | number;
  versionId: string | number;
}>;


export type SetLiveVersionMutation = { setLiveVersion: { errors: Array<{ message: string } | null> | null } | null };

export type AssistantConfigVersionUpdatedSubscriptionVariables = Exact<{ [key: string]: never; }>;


export type AssistantConfigVersionUpdatedSubscription = { assistantConfigVersionUpdated: { id: string | null, majorVersion: number | null, minorVersion: number | null, versionLabel: string | null, model: string | null, prompt: string | null, settings: unknown, inputGuardrails: unknown, outputGuardrails: unknown, status: string | null, isLive: boolean | null, deprecatedAt: string | null, insertedAt: string | null, updatedAt: string | null, vectorStore: { id: string | null, knowledgeBaseVersionId: string | null, files: Array<{ id: string | null, name: string | null, fileSize: number | null } | null> | null } | null } | null };

export type GeneratePromptMutationVariables = Exact<{
  input: PromptGeneratorInput;
}>;


export type GeneratePromptMutation = { generatePrompt: { promptGeneration: { id: string | null, status: string | null, generatedPrompt: string | null, errorMessage: string | null } | null, errors: Array<{ message: string } | null> | null } | null };

export type PromptGenerationQueryVariables = Exact<{
  id: string | number;
}>;


export type PromptGenerationQuery = { promptGeneration: { promptGeneration: { id: string | null, status: string | null, generatedPrompt: string | null, errorMessage: string | null } | null, errors: Array<{ message: string } | null> | null } | null };

export type CurrentUserQueryVariables = Exact<{ [key: string]: never; }>;


export type CurrentUserQuery = { currentUser: { user: { id: string | null, name: string | null, accessRoles: Array<{ label: string | null } | null> | null, language: { locale: string | null } | null, organization: { id: string | null, activeLanguages: Array<{ id: string | null, label: string | null, labelLocale: string | null, locale: string | null, localized: boolean | null } | null> | null } | null } | null } | null };

export type ContactsQueryVariables = Exact<{
  filter?: ContactFilter | null | undefined;
  opts?: Opts | null | undefined;
}>;


export type ContactsQuery = { countContacts: number | null, contacts: Array<{ id: string | null, name: string | null, maskedPhone: string | null, status: ContactStatusEnum | null, lastMessageAt: string | null } | null> | null };

export type AskGlificMutationVariables = Exact<{
  input: AskGlificInput;
}>;


export type AskGlificMutation = { askGlific: { errors: Array<{ message: string } | null> | null } | null };

export type AskGlificResponseSubscriptionVariables = Exact<{
  organizationId: string | number;
}>;


export type AskGlificResponseSubscription = { askGlificResponse: { answer: string | null, conversationId: string | null, messageId: string | null, requestId: string | null, errors: Array<{ message: string } | null> | null } | null };

export type AskGlificFeedbackMutationVariables = Exact<{
  input: AskGlificFeedbackInput;
}>;


export type AskGlificFeedbackMutation = { askGlificFeedback: { success: boolean | null } | null };

export type GupshupQueryVariables = Exact<{
  shortcode: string;
  filter?: ProviderFilter | null | undefined;
}>;


export type GupshupQuery = { providers: Array<{ id: string | null, name: string | null, keys: unknown } | null> | null, credential: { credential: { id: string | null, isActive: boolean | null, keys: unknown, secrets: unknown } | null } | null };

export type CreateGupshupCredentialMutationVariables = Exact<{
  input: CredentialInput;
}>;


export type CreateGupshupCredentialMutation = { createCredential: { credential: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type UpdateGupshupCredentialMutationVariables = Exact<{
  id: string | number;
  input: CredentialInput;
}>;


export type UpdateGupshupCredentialMutation = { updateCredential: { credential: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type InteractiveMessagesQueryVariables = Exact<{
  filter: InteractiveTemplateFilter;
  opts: Opts;
}>;


export type InteractiveMessagesQuery = { countInteractiveTemplates: number | null, interactiveTemplates: Array<{ id: string | null, label: string | null, type: InteractiveMessageTypeEnum | null, interactiveContent: unknown, translations: unknown, language: { id: string | null } | null } | null> | null };

export type InteractiveMessageOrderQueryVariables = Exact<{ [key: string]: never; }>;


export type InteractiveMessageOrderQuery = { interactiveTemplates: Array<{ id: string | null } | null> | null };

export type InteractiveMessageQueryVariables = Exact<{
  id: string | number;
}>;


export type InteractiveMessageQuery = { interactiveTemplate: { interactiveTemplate: { id: string | null, label: string | null, type: InteractiveMessageTypeEnum | null, interactiveContent: unknown, translations: unknown, sendWithTitle: boolean | null, language: { id: string | null } | null, tag: { id: string | null, label: string | null } | null } | null } | null };

export type InteractiveLanguagesQueryVariables = Exact<{ [key: string]: never; }>;


export type InteractiveLanguagesQuery = { currentUser: { user: { organization: { defaultLanguage: { id: string | null } | null, activeLanguages: Array<{ id: string | null, label: string | null, labelLocale: string | null, locale: string | null } | null> | null } | null } | null } | null };

export type DeleteInteractiveMessageMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteInteractiveMessageMutation = { deleteInteractiveTemplate: { errors: Array<{ message: string } | null> | null } | null };

export type CopyInteractiveMessageMutationVariables = Exact<{
  id: string | number;
  input?: InteractiveTemplateInput | null | undefined;
}>;


export type CopyInteractiveMessageMutation = { copyInteractiveTemplate: { interactiveTemplate: { id: string | null } | null, errors: Array<{ message: string } | null> | null } | null };

export type CreateInteractiveMessageMutationVariables = Exact<{
  input: InteractiveTemplateInput;
}>;


export type CreateInteractiveMessageMutation = { createInteractiveTemplate: { message: string | null, interactiveTemplate: { id: string | null } | null, errors: Array<{ message: string } | null> | null } | null };

export type UpdateInteractiveMessageMutationVariables = Exact<{
  id: string | number;
  input: InteractiveTemplateInput;
}>;


export type UpdateInteractiveMessageMutation = { updateInteractiveTemplate: { message: string | null, interactiveTemplate: { id: string | null } | null, errors: Array<{ message: string } | null> | null } | null };

export type MessageTagsQueryVariables = Exact<{ [key: string]: never; }>;


export type MessageTagsQuery = { tags: Array<{ id: string | null, label: string | null } | null> | null };

export type UpdateLanguageMutationVariables = Exact<{
  input: CurrentUserInput;
}>;


export type UpdateLanguageMutation = { updateCurrentUser: { user: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type UnreadNotificationsQueryVariables = Exact<{ [key: string]: never; }>;


export type UnreadNotificationsQuery = { countNotifications: number | null };

export type RecentNotificationsQueryVariables = Exact<{
  opts?: Opts | null | undefined;
}>;


export type RecentNotificationsQuery = { notifications: Array<{ id: string | null, category: string | null, message: string | null, severity: unknown, isRead: boolean | null, insertedAt: string | null } | null> | null };

export type MarkNotificationsReadMutationVariables = Exact<{ [key: string]: never; }>;


export type MarkNotificationsReadMutation = { markNotificationAsRead: boolean | null };

export type OrganizationFlowsQueryVariables = Exact<{
  filter?: FlowFilter | null | undefined;
  opts?: Opts | null | undefined;
}>;


export type OrganizationFlowsQuery = { organization: { organization: { id: string | null, newcontactFlowId: string | null, optinFlowId: string | null, regxFlow: { flowId: string | null, regx: string | null, regxOpt: string | null } | null, outOfOffice: { enabled: boolean | null, startTime: string | null, endTime: string | null, flowId: string | null, defaultFlowId: string | null, enabledDays: Array<{ id: number | null, enabled: boolean | null } | null> | null } | null } | null } | null, flows: Array<{ id: string | null, name: string | null } | null> | null };

export type UpdateOrganizationFlowsMutationVariables = Exact<{
  id: string | number;
  input: OrganizationInput;
}>;


export type UpdateOrganizationFlowsMutation = { updateOrganization: { organization: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type OrganizationQueryVariables = Exact<{ [key: string]: never; }>;


export type OrganizationQuery = { organization: { organization: { id: string | null, name: string | null, isTrialOrg: boolean | null, isSuspended: boolean | null, trialExpirationDate: string | null, bsp: { shortcode: string | null } | null } | null } | null };

export type OrganizationServicesQueryVariables = Exact<{ [key: string]: never; }>;


export type OrganizationServicesQuery = { organizationServices: { aiGuardrailEnabled: boolean | null, askGlificEnabled: boolean | null, glificAiEnabled: boolean | null, certificateEnabled: boolean | null, promptGeneratorEnabled: boolean | null, rolesAndPermission: boolean | null, ticketingEnabled: boolean | null, whatsappFormsEnabled: boolean | null, whatsappGroupEnabled: boolean | null, webChannelEnabled: boolean | null } | null };

export type IntegrationSettingsQueryVariables = Exact<{
  shortcode: string;
  filter?: ProviderFilter | null | undefined;
}>;


export type IntegrationSettingsQuery = { providers: Array<{ id: string | null, name: string | null, keys: unknown, secrets: unknown } | null> | null, credential: { credential: { id: string | null, isActive: boolean | null, keys: unknown, secrets: unknown } | null } | null };

export type CreateIntegrationCredentialMutationVariables = Exact<{
  input: CredentialInput;
}>;


export type CreateIntegrationCredentialMutation = { createCredential: { credential: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type UpdateIntegrationCredentialMutationVariables = Exact<{
  id: string | number;
  input: CredentialInput;
}>;


export type UpdateIntegrationCredentialMutation = { updateCredential: { credential: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type OrganizationSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type OrganizationSettingsQuery = { organization: { organization: { id: string | null, name: string | null, signaturePhrase: string | null, contact: { phone: string | null } | null, defaultLanguage: { id: string | null } | null, activeLanguages: Array<{ id: string | null } | null> | null, setting: { lowBalanceThreshold: string | null, criticalBalanceThreshold: string | null, sendWarningMail: boolean | null, allowBotNumberUpdate: boolean | null } | null } | null } | null };

export type SettingsLanguagesQueryVariables = Exact<{
  opts?: Opts | null | undefined;
}>;


export type SettingsLanguagesQuery = { languages: Array<{ id: string | null, label: string | null } | null> | null };

export type QualityRatingQueryVariables = Exact<{ [key: string]: never; }>;


export type QualityRatingQuery = { qualityRating: { currentLimit: string | null } | null };

export type SettingsProvidersQueryVariables = Exact<{ [key: string]: never; }>;


export type SettingsProvidersQuery = { providers: Array<{ id: string | null, name: string | null, shortcode: string | null } | null> | null };

export type ProviderSettingsQueryVariables = Exact<{
  filter?: ProviderFilter | null | undefined;
}>;


export type ProviderSettingsQuery = { providers: Array<{ id: string | null, name: string | null, shortcode: string | null, keys: unknown, secrets: unknown } | null> | null };

export type ProviderCredentialQueryVariables = Exact<{
  shortcode: string;
}>;


export type ProviderCredentialQuery = { credential: { credential: { id: string | null, isActive: boolean | null, keys: unknown, secrets: unknown } | null } | null };

export type CreateCredentialMutationVariables = Exact<{
  input: CredentialInput;
}>;


export type CreateCredentialMutation = { createCredential: { credential: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type UpdateCredentialMutationVariables = Exact<{
  id: string | number;
  input: CredentialInput;
}>;


export type UpdateCredentialMutation = { updateCredential: { credential: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type UpdateOrganizationSettingsMutationVariables = Exact<{
  id: string | number;
  input: OrganizationInput;
}>;


export type UpdateOrganizationSettingsMutation = { updateOrganization: { organization: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type WalletBalanceQueryVariables = Exact<{ [key: string]: never; }>;


export type WalletBalanceQuery = { bspbalance: unknown };

export type WalletBalanceUpdatedSubscriptionVariables = Exact<{
  organizationId: string | number;
}>;


export type WalletBalanceUpdatedSubscription = { bspBalance: unknown };

export type StaffQueryVariables = Exact<{
  filter?: UserFilter | null | undefined;
  opts?: Opts | null | undefined;
}>;


export type StaffQuery = { countUsers: number | null, users: Array<{ id: string | null, name: string | null, phone: string | null, isRestricted: boolean | null, accessRoles: Array<{ id: string | null, label: string | null } | null> | null, groups: Array<{ id: string | null, label: string | null } | null> | null, contact: { id: string | null } | null } | null> | null };

export type StaffRolesQueryVariables = Exact<{ [key: string]: never; }>;


export type StaffRolesQuery = { accessRoles: Array<{ id: string | null, label: string | null, isReserved: boolean | null } | null> | null };

export type StaffCollectionsQueryVariables = Exact<{
  opts?: Opts | null | undefined;
}>;


export type StaffCollectionsQuery = { groups: Array<{ id: string | null, label: string | null } | null> | null };

export type StaffOrganizationPhoneQueryVariables = Exact<{ [key: string]: never; }>;


export type StaffOrganizationPhoneQuery = { organization: { organization: { id: string | null, contact: { phone: string | null } | null } | null } | null };

export type UpdateStaffMutationVariables = Exact<{
  id: string | number;
  input: UserInput;
}>;


export type UpdateStaffMutation = { updateUser: { user: { id: string | null } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type DeleteStaffMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteStaffMutation = { deleteUser: { errors: Array<{ key: string, message: string } | null> | null } | null };

export type WebChannelQueryVariables = Exact<{
  shortcode: string;
  filter?: ProviderFilter | null | undefined;
}>;


export type WebChannelQuery = { providers: Array<{ id: string | null, keys: unknown } | null> | null, credential: { credential: { id: string | null, isActive: boolean | null, keys: unknown, secrets: unknown } | null } | null, organization: { organization: { id: string | null, shortcode: string | null } | null } | null };

export type CreateWebChannelCredentialMutationVariables = Exact<{
  input: CredentialInput;
}>;


export type CreateWebChannelCredentialMutation = { createCredential: { credential: { id: string | null, isActive: boolean | null, keys: unknown, secrets: unknown } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type UpdateWebChannelCredentialMutationVariables = Exact<{
  id: string | number;
  input: CredentialInput;
}>;


export type UpdateWebChannelCredentialMutation = { updateCredential: { credential: { id: string | null, isActive: boolean | null, keys: unknown, secrets: unknown } | null, errors: Array<{ key: string, message: string } | null> | null } | null };

export type UploadWebChannelLogoMutationVariables = Exact<{
  media: unknown;
  extension: string;
  maxSizeKb?: number | null | undefined;
  folder?: string | null | undefined;
}>;


export type UploadWebChannelLogoMutation = { uploadMedia: string | null };
