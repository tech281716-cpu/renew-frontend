import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, ExternalLink, Info, Loader2, RefreshCw, Trash2, Upload } from 'lucide-react'
import { ApiError } from '@/api/client.js'
import {
  deleteSellerKycDocument,
  fetchSellerVerification,
  replaceSellerKycDocument,
  submitSellerVerification,
  updateSellerVerificationBusiness,
  uploadSellerKycDocument,
} from '@/api/seller.js'
import { AuthField } from '@/components/auth/AuthField.jsx'
import { DashboardPageHeader, DashboardState } from '@/components/shared/DashboardPrimitives.jsx'
import { useAuth } from '@/context/AuthContext.jsx'
import { SellerDashboardLayout } from '@/layouts/Dashboard/SellerDashboardLayout.jsx'

const BUSINESS_TYPES = [
  ['proprietorship', 'Proprietorship'],
  ['partnership', 'Partnership'],
  ['llp', 'LLP'],
  ['private_limited', 'Private Limited'],
  ['public_limited', 'Public Limited'],
  ['other', 'Other'],
]

export function SellerVerificationPage() {
  const queryClient = useQueryClient()
  const { refreshSession } = useAuth()
  const query = useQuery({ queryKey: ['seller', 'verification'], queryFn: fetchSellerVerification })

  const [bizDraft, setBizDraft] = useState(null)
  const [docFiles, setDocFiles] = useState({})
  const [docErrors, setDocErrors] = useState({})
  const fileInputRefs = useRef({})
  const autoSubmitDocRef = useRef({})
  const [selectedCategoryIds, setSelectedCategoryIds] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const data = query.data
  const b = bizDraft ?? data?.business ?? {
    storeName: '',
    businessName: '',
    businessType: 'proprietorship',
    gstin: '',
    stateCode: '',
    serviceRegion: '',
    supportEmail: '',
    supportPhone: '',
  }

  const initialRequestedIds = (data?.categoryRequests || [])
    .filter((r) => r.requestType === 'initial' && r.status !== 'superseded')
    .map((r) => Number(r.categoryId))
  const effectiveCategoryIds = selectedCategoryIds ?? initialRequestedIds

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['seller'] })
    await refreshSession()
  }

  const saveBusiness = useMutation({
    mutationFn: updateSellerVerificationBusiness,
    onSuccess: async () => {
      setBizDraft(null)
      setFieldErrors({})
      setErrorMessage('')
      setStatusMessage('Onboarding business information saved.')
      await refreshAll()
    },
    onError: (err) => {
      setStatusMessage('')
      if (err instanceof ApiError && err.fieldErrors) setFieldErrors(err.fieldErrors)
      setErrorMessage(err.message)
    },
  })

  const uploadDoc = useMutation({
    mutationFn: uploadSellerKycDocument,
    onSuccess: async (_res, vars) => {
      setDocFiles((prev) => ({ ...prev, [vars.docType]: null }))
      setDocErrors((prev) => ({ ...prev, [vars.docType]: '' }))
      if (fileInputRefs.current[vars.docType]) fileInputRefs.current[vars.docType].value = ''
      setErrorMessage('')
      setStatusMessage('Sample KYC document uploaded.')
      await refreshAll()
    },
    onError: (err, vars) => {
      setStatusMessage('')
      setDocErrors((prev) => ({ ...prev, [vars.docType]: err.message }))
      setErrorMessage(err.message)
    },
  })

  const replaceDoc = useMutation({
    mutationFn: ({ documentId, docType, file }) => replaceSellerKycDocument(documentId, { docType, file }),
    onSuccess: async (_res, vars) => {
      setDocFiles((prev) => ({ ...prev, [vars.docType]: null }))
      setDocErrors((prev) => ({ ...prev, [vars.docType]: '' }))
      if (fileInputRefs.current[vars.docType]) fileInputRefs.current[vars.docType].value = ''
      setErrorMessage('')
      setStatusMessage('Sample KYC document replaced.')
      await refreshAll()
    },
    onError: (err, vars) => {
      setStatusMessage('')
      setDocErrors((prev) => ({ ...prev, [vars.docType]: err.message }))
      setErrorMessage(err.message)
    },
  })

  const removeDoc = useMutation({
    mutationFn: deleteSellerKycDocument,
    onSuccess: async () => {
      setErrorMessage('')
      setStatusMessage('Document removed.')
      await refreshAll()
    },
    onError: (err) => {
      setStatusMessage('')
      setErrorMessage(err.message)
    },
  })

  const submitKyc = useMutation({
    mutationFn: submitSellerVerification,
    onSuccess: async () => {
      setErrorMessage('')
      setStatusMessage('Verification application submitted for administrator review.')
      await refreshAll()
    },
    onError: (err) => {
      setStatusMessage('')
      setErrorMessage(err.message)
    },
  })

  function handleBusinessSubmit(e) {
    e.preventDefault()
    setStatusMessage('')
    setErrorMessage('')
    saveBusiness.mutate({
      storeName: b.storeName.trim(),
      businessName: b.businessName.trim(),
      businessType: b.businessType,
      gstin: b.gstin.trim() || null,
      stateCode: b.stateCode.trim().toUpperCase(),
      serviceRegion: b.serviceRegion.trim(),
      supportEmail: b.supportEmail.trim(),
      supportPhone: b.supportPhone.trim(),
    })
  }

  function submitDocFile(docType, file, existingDoc) {
    if (file.size === 0) {
      setDocErrors((prev) => ({ ...prev, [docType]: 'Selected file is empty.' }))
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setDocErrors((prev) => ({ ...prev, [docType]: 'Document must not exceed 2 MB.' }))
      return
    }
    if (existingDoc) {
      replaceDoc.mutate({ documentId: existingDoc.id, docType, file })
    } else {
      uploadDoc.mutate({ docType, file })
    }
  }

  function handleDocAction(docType, existingDoc) {
    setStatusMessage('')
    setErrorMessage('')
    const file = docFiles[docType]
    if (!file) {
      autoSubmitDocRef.current[docType] = true
      fileInputRefs.current[docType]?.click()
      return
    }
    submitDocFile(docType, file, existingDoc)
  }

  function toggleCategory(catId) {
    const id = Number(catId)
    const next = effectiveCategoryIds.includes(id)
      ? effectiveCategoryIds.filter((x) => x !== id)
      : [...effectiveCategoryIds, id]
    setSelectedCategoryIds(next)
  }

  return (
    <SellerDashboardLayout breadcrumbs={[{ label: 'Verification' }]}>
      <DashboardPageHeader
        title="Seller verification"
        description="Complete your business profile, upload sample KYC documents, and submit for Super Admin approval."
      />

      {query.isPending ? (
        <DashboardState state="loading" title="Loading verification status" message="Checking your KYC record." />
      ) : query.isError ? (
        <DashboardState state="error" title="Could not load verification" message={query.error?.message} onRetry={() => query.refetch()} />
      ) : (
        <>
          {statusMessage && <div className="auth-banner is-success" role="status"><CheckCircle2 size={17} /><span>{statusMessage}</span></div>}
          {errorMessage && <div className="auth-banner is-error" role="alert"><AlertCircle size={17} /><span>{errorMessage}</span></div>}

          <section className="dash-panel">
            <div className="dash-panel-header">
              <h2>Current KYC status</h2>
              <span className="dash-status-pill">{data.kycStatus}</span>
            </div>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--aw-slate)' }}>
              Business fields: <strong>{data.completeness?.completedFieldsCount ?? data.profileCompleteness.completed} / {data.completeness?.totalFieldsCount ?? data.profileCompleteness.total}</strong> ·
              Required documents: <strong>{data.completeness?.completedDocsCount ?? 0} / {data.completeness?.totalDocsCount ?? 4}</strong>
            </p>
            {data.reviewNote && (
              <div className="auth-banner is-info" role="note">
                <Info size={17} aria-hidden="true" />
                <span><strong>Reviewer remark:</strong> {data.reviewNote}</span>
              </div>
            )}
            <div className="auth-banner is-info" role="note">
              <Info size={17} aria-hidden="true" />
              <span>{data.demoNotice || 'Demo verification uses synthetic sample documents only.'}</span>
            </div>
          </section>

          <section className="dash-panel">
            <h2>1. Business onboarding details</h2>
            <form className="auth-form" onSubmit={handleBusinessSubmit} noValidate>
              <div className="auth-grid-2">
                <AuthField id="kyc-store-name" label="Store name" error={fieldErrors.storeName} required>
                  {({ id }) => (
                    <input id={id} className="auth-input" value={b.storeName} disabled={!data.isEditable} onChange={(e) => setBizDraft({ ...b, storeName: e.target.value })} required />
                  )}
                </AuthField>
                <AuthField id="kyc-business-name" label="Legal business name" error={fieldErrors.businessName} required>
                  {({ id }) => (
                    <input id={id} className="auth-input" value={b.businessName} disabled={!data.isEditable} onChange={(e) => setBizDraft({ ...b, businessName: e.target.value })} required />
                  )}
                </AuthField>
              </div>
              <div className="auth-grid-2">
                <AuthField id="kyc-business-type" label="Business type" error={fieldErrors.businessType} required>
                  {({ id }) => (
                    <select id={id} className="auth-input" value={b.businessType} disabled={!data.isEditable} onChange={(e) => setBizDraft({ ...b, businessType: e.target.value })}>
                      {BUSINESS_TYPES.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
                    </select>
                  )}
                </AuthField>
                <AuthField id="kyc-state-code" label="State code" error={fieldErrors.stateCode} required>
                  {({ id }) => (
                    <input id={id} className="auth-input" value={b.stateCode} disabled={!data.isEditable} onChange={(e) => setBizDraft({ ...b, stateCode: e.target.value })} maxLength={10} required />
                  )}
                </AuthField>
              </div>
              <div className="auth-grid-2">
                <AuthField id="kyc-service-region" label="Registered / dispatch region (online-only or physical)" error={fieldErrors.serviceRegion} required>
                  {({ id }) => (
                    <input id={id} className="auth-input" value={b.serviceRegion} disabled={!data.isEditable} onChange={(e) => setBizDraft({ ...b, serviceRegion: e.target.value })} placeholder="Pune, Maharashtra (or PAN-India dispatch)" required />
                  )}
                </AuthField>
                <AuthField id="kyc-gstin" label="Sample GSTIN (optional)" error={fieldErrors.gstin}>
                  {({ id }) => (
                    <input id={id} className="auth-input" value={b.gstin} disabled={!data.isEditable} onChange={(e) => setBizDraft({ ...b, gstin: e.target.value })} maxLength={15} placeholder="15-char sample GSTIN" />
                  )}
                </AuthField>
              </div>
              <div className="auth-grid-2">
                <AuthField id="kyc-support-email" label="Business contact email" error={fieldErrors.supportEmail} required>
                  {({ id }) => (
                    <input id={id} type="email" className="auth-input" value={b.supportEmail} disabled={!data.isEditable} onChange={(e) => setBizDraft({ ...b, supportEmail: e.target.value })} required />
                  )}
                </AuthField>
                <AuthField id="kyc-support-phone" label="Business contact phone" error={fieldErrors.supportPhone} required>
                  {({ id }) => (
                    <input id={id} type="tel" className="auth-input" value={b.supportPhone} disabled={!data.isEditable} onChange={(e) => setBizDraft({ ...b, supportPhone: e.target.value })} required />
                  )}
                </AuthField>
              </div>
              {data.isEditable && (
                <button className="button button-outline" type="submit" disabled={saveBusiness.isPending}>
                  {saveBusiness.isPending ? 'Saving…' : 'Save business details'}
                </button>
              )}
            </form>
          </section>

          <section className="dash-panel">
            <h2>2. Sample KYC documents (4 required)</h2>
            <p style={{ margin: '0 0 12px', fontSize: 14, color: 'var(--aw-slate)' }}>
              Upload one valid PDF, PNG, or JPEG sample (max 2 MB) for each required document slot.
            </p>
            <div style={{ display: 'grid', gap: 12 }}>
              {(data.requiredDocuments || []).map((reqDoc) => {
                const existingDoc = (data.documents || []).find((d) => d.docType === reqDoc.docType)
                const rowError = docErrors[reqDoc.docType] || ''
                const isRowBusy =
                  (uploadDoc.isPending && uploadDoc.variables?.docType === reqDoc.docType) ||
                  (replaceDoc.isPending && replaceDoc.variables?.docType === reqDoc.docType)
                return (
                  <div
                    key={reqDoc.docType}
                    data-testid={`kyc-doc-slot-${reqDoc.docType}`}
                    style={{
                      border: '1px solid var(--aw-border)',
                      borderRadius: 12,
                      padding: 14,
                      display: 'grid',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div>
                        <strong>{reqDoc.label}</strong>
                        <div style={{ fontSize: 13, color: 'var(--aw-slate)' }}>
                          {existingDoc ? `${existingDoc.originalFilename}` : 'Not uploaded yet'}
                        </div>
                      </div>
                      <span className="dash-status-pill">{existingDoc ? existingDoc.status : 'missing'}</span>
                    </div>
                    {rowError && <div style={{ color: '#b91c1c', fontSize: 13 }} role="alert">{rowError}</div>}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      {data.isEditable && (
                        <>
                          <input
                            ref={(el) => {
                              fileInputRefs.current[reqDoc.docType] = el
                            }}
                            type="file"
                            style={{ maxWidth: '100%', minWidth: 0 }}
                            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                            aria-label={`${reqDoc.label} file`}
                            onChange={(e) => {
                              const file = e.target.files?.[0] || null
                              setDocErrors((prev) => ({ ...prev, [reqDoc.docType]: '' }))
                              if (file && autoSubmitDocRef.current[reqDoc.docType]) {
                                autoSubmitDocRef.current[reqDoc.docType] = false
                                setDocFiles((prev) => ({ ...prev, [reqDoc.docType]: file }))
                                submitDocFile(reqDoc.docType, file, existingDoc)
                                return
                              }
                              autoSubmitDocRef.current[reqDoc.docType] = false
                              setDocFiles((prev) => ({ ...prev, [reqDoc.docType]: file }))
                            }}
                          />
                          <button
                            className="button button-amber"
                            type="button"
                            disabled={isRowBusy}
                            onClick={() => handleDocAction(reqDoc.docType, existingDoc)}
                          >
                            {isRowBusy ? <Loader2 size={14} className="auth-spinner" /> : existingDoc ? <RefreshCw size={14} /> : <Upload size={14} />}
                            <span>{isRowBusy ? 'Uploading…' : existingDoc ? 'Replace' : 'Upload'}</span>
                          </button>
                        </>
                      )}
                      {existingDoc && (
                        <>
                          <a className="button button-outline" href={`/api/v1/seller/verification/documents/${existingDoc.id}/content`} target="_blank" rel="noreferrer">
                            <ExternalLink size={14} aria-hidden="true" /> <span>View</span>
                          </a>
                          {data.isEditable && (
                            <button className="button button-outline" type="button" onClick={() => removeDoc.mutate(existingDoc.id)}>
                              <Trash2 size={14} aria-hidden="true" /> <span>Remove</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="dash-panel">
            <h2>3. Product categories to sell</h2>
            <p style={{ margin: '0 0 12px', fontSize: 14, color: 'var(--aw-slate)' }}>
              Select the renewable energy product categories you want to sell. Super Admin reviews each requested category.
            </p>
            {(data.availableCategories || []).length === 0 ? (
              <DashboardState state="empty" title="No active categories available" message="Ask an administrator to activate marketplace categories." />
            ) : (
              <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                {(data.availableCategories || []).map((cat) => {
                  const checked = effectiveCategoryIds.includes(Number(cat.id))
                  return (
                    <label
                      key={cat.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: 12,
                        borderRadius: 10,
                        border: checked ? '1.5px solid var(--aw-amber-deep)' : '1px solid var(--aw-border)',
                        cursor: data.isEditable ? 'pointer' : 'default',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!data.isEditable}
                        onChange={() => toggleCategory(cat.id)}
                      />
                      <span>
                        <strong>{cat.name}</strong>
                        {cat.description && <span style={{ display: 'block', fontSize: 12, color: 'var(--aw-slate)' }}>{cat.description}</span>}
                      </span>
                    </label>
                  )
                })}
              </div>
            )}
          </section>

          <section className="dash-panel">
            <div className="dash-panel-header">
              <h2>4. Submit for administrator review</h2>
              {data.isEditable && (
                <button
                  className="button button-amber"
                  type="button"
                  disabled={submitKyc.isPending || !data.completeness?.readyToSubmit || effectiveCategoryIds.length === 0}
                  onClick={() => submitKyc.mutate({ categoryIds: effectiveCategoryIds })}
                >
                  {submitKyc.isPending ? 'Submitting…' : 'Submit application'}
                </button>
              )}
            </div>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--aw-grey)' }}>
              {data.kycStatus === 'approved'
                ? 'Your seller verification is approved.'
                : data.kycStatus === 'submitted' || data.kycStatus === 'under_review'
                  ? 'Your application is locked while under administrator review.'
                  : data.completeness?.readyToSubmit && effectiveCategoryIds.length > 0
                    ? 'All required business fields, 4 sample documents, and category selections are complete. Ready to submit.'
                    : 'Complete all required business fields, upload all 4 sample documents, and select at least 1 category to enable submission.'}
            </p>
          </section>
        </>
      )}
    </SellerDashboardLayout>
  )
}
