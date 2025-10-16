import React, { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Layout } from '@/components/Layout';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Building2, FolderOpen, Calendar, Eye, Loader2, Search, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocation } from 'wouter';
import { CompanyRegistrationModal } from '@/components/CompanyRegistrationModal';



// FIXED: Use timestamp to force fresh load every time
const landscapeImage = `/header_bg.jpg?t=${new Date().getTime()}`;

// Debounce hook for search
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function MyCompanies() {
  const { user } = useAuth();
  const { t, currentLanguage } = useLanguage();
  const [location, setLocation] = useLocation();
  const [showCompanyModal, setShowCompanyModal] = useState(false);

  // Get employeeId from URL - updates when location changes
  const [employeeId, setEmployeeId] = useState<string | null>(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('employeeId');
  });

  // Update employeeId when URL changes
  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    setEmployeeId(urlParams.get('employeeId'));
  }, [location]);

  // Redirect company owners to their own dashboard
  if (user?.role === 'company_owner') {
    setLocation('/');
    return null;
  }


  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(25);
  
  // Debounce search query
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  // Calculate pagination
  const offset = (currentPage - 1) * pageSize;

  // Fetch ALL companies - either for specific employee or current user
  const { data: companiesData, isLoading, error, refetch } = useQuery({
    queryKey: employeeId ? ['/api/team-member', employeeId, 'companies'] : ['/api/my-companies-all'],
    queryFn: async () => {
      const url = employeeId 
        ? `/api/team-member/${employeeId}/companies`
        : '/api/my-companies-all';
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch companies: ${response.status}`);
      }
      const data = await response.json();
      return data;
    },
    retry: 1, // Reduce retries
    staleTime: 0, // No caching to ensure fresh data
    gcTime: 0, // Don't keep in cache
    refetchOnWindowFocus: true, // Refresh on focus to get latest status
    refetchOnMount: true, // Always fetch fresh data on mount
  });

  const companiesArray = companiesData?.companies || [];
  
  // CLIENT-SIDE filtering (no server calls!) 
  const filteredCompanies = useMemo(() => {
    if (!debouncedSearchQuery.trim()) return companiesArray;
    
    const query = debouncedSearchQuery.toLowerCase().trim();
    return companiesArray.filter((company: any) => 
      company.companyName?.toLowerCase().includes(query) ||
      company.representativeFirstName?.toLowerCase().includes(query) ||
      company.representativeLastName?.toLowerCase().includes(query) ||
      company.partitaIva?.toLowerCase().includes(query) ||
      company.city?.toLowerCase().includes(query) ||
      company.province?.toLowerCase().includes(query)
    );
  }, [companiesArray, debouncedSearchQuery]);

  // CLIENT-SIDE pagination 
  const totalCompanies = filteredCompanies.length;
  const totalPages = Math.ceil(totalCompanies / pageSize);
  const paginatedCompanies = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    return filteredCompanies.slice(start, end);
  }, [filteredCompanies, currentPage, pageSize]);

  // Reset to first page when search changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchQuery]);

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'registration_confirmed': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'blockchain_certified': return 'bg-green-100 text-green-800 border-green-200';
      case 'approved': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'verified': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'pending': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-orange-100 text-orange-800 border-orange-200';
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
            <p className="text-slate-600">{t('loadingCompanies')}</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="text-center py-8">
          <p className="text-red-500 mb-4">{t('errorLoadingCompanies')}</p>
          <Button onClick={() => window.location.reload()}>{t('retry')}</Button>
        </div>
      </Layout>
    );
  }

  // Get employee name if viewing another employee's companies
  const employeeName = employeeId && companiesData?.employee?.fullName 
    ? companiesData.employee.fullName 
    : null;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header with Register Button */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-light text-slate-700">
              {t('myCompanies')}
              {employeeName && (
                <span className="text-lg font-normal text-slate-500 ml-3">
                  - {employeeName}
                </span>
              )}
            </h1>
            <p className="text-slate-600 mt-2">
              {t('allMyCompaniesOverview')}
            </p>
          </div>
          
          <Button 
            onClick={() => setShowCompanyModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center"
          >
            <Building2 className="w-4 h-4 mr-2" />
            {t('registerNewCompany')}
          </Button>
        </div>

        {/* Search Bar */}
        {companiesArray && companiesArray.length > 0 && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <Input
                type="text"
                placeholder={t('searchCompanyPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-10 py-3 text-lg border-slate-300 focus:border-blue-500 focus:ring-blue-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
            {searchQuery && (
              <div className="mt-3 text-sm text-slate-600">
                {filteredCompanies.length === 1 
                  ? t('oneCompanyFoundFor', { query: searchQuery })
                  : t('companiesFoundFor', { count: filteredCompanies.length, query: searchQuery })
                }
              </div>
            )}
          </div>
        )}

        {/* Companies Banking-Style List or Empty State */}
        {!isLoading && companiesData && companiesArray.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-lg border border-slate-200 shadow-sm">
            <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-6" />
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              {t('noCompaniesRegistered')}
            </h3>
            <p className="text-slate-600 mb-6">
              {t('startByRegisteringFirstCompany')}
            </p>

          </div>
        ) : !isLoading ? (
          <>
            {/* No results message */}
            {searchQuery && filteredCompanies.length === 0 && (
              <div className="text-center py-12 bg-white rounded-lg border border-slate-200 shadow-sm">
                <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  {t('noResultsFound')}
                </h3>
                <p className="text-slate-600 mb-4">
                  {t('noCompaniesFoundFor', { query: searchQuery })}
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => setSearchQuery('')}
                  className="border-slate-300 text-slate-700 hover:bg-white"
                >
                  {t('clearSearch')}
                </Button>
              </div>
            )}
            
            {/* Nature Header Strip */}
            {(!searchQuery || filteredCompanies.length > 0) && (
              <div className="mb-8 rounded-lg overflow-hidden shadow-lg">
                <div 
                  className="h-48 relative bg-cover"
                  style={{
                    backgroundImage: `url(${landscapeImage})`,
                    backgroundPosition: 'center 35%'
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-900/40 via-transparent to-blue-900/30"></div>
                  <div className="absolute inset-0 flex items-center justify-between px-8 gap-6">
                    <div className="backdrop-blur-md bg-white/10 border border-white/20 rounded-lg px-6 py-4 shadow-lg">
                      <h2 className="text-xl font-semibold mb-1 text-white">
                        {t('sustainableCompanyManagement')}
                      </h2>
                      <p className="text-white/90 text-sm">
                        {t('trackingProgressGreenerFuture')}
                      </p>
                    </div>
                    <div className="backdrop-blur-md bg-white/10 border border-white/20 rounded-lg px-6 py-4 text-right shadow-lg">
                      <div className="text-3xl font-bold text-white">
                        {filteredCompanies.length}
                      </div>
                      <div className="text-sm text-white/90">
                        {t('registeredCompanies')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Banking-Style Companies List - PERFORMANCE OPTIMIZED */}
            {(!searchQuery || filteredCompanies.length > 0) && (
              <div className="space-y-4">
                {paginatedCompanies.map((company: any, index: number) => (
                  <div key={company.id} className="bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 relative overflow-hidden group">

                    {/* Company Entry Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white relative z-10">
                      {/* UBS-Style Orange Accent Bar */}
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-emerald-400 to-emerald-600 group-hover:w-2 transition-all duration-300"></div>
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          company.status === 'approved' ? 'bg-gradient-to-br from-green-500 to-emerald-600' :
                          company.status === 'verified' ? 'bg-gradient-to-br from-blue-500 to-indigo-600' :
                          'bg-gradient-to-br from-purple-500 to-violet-600'
                        }`}>
                          <Building2 className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className="text-lg font-medium text-slate-900">{company.companyName}</h3>
                          <p className="text-sm text-slate-500">P.IVA: {company.partitaIva}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Badge 
                          className={`text-xs px-3 py-1 rounded-full font-medium ${getStatusBadgeColor(company.status || 'pending')}`}
                        >
                          {company.status === 'blockchain_certified' ? (
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              <span className="font-bold text-blue-700">CERTIFIED</span>
                            </div>
                          ) : company.status === 'registration_confirmed' ? (
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                              <span className="font-bold text-orange-700">PENDING PAYMENT</span>
                            </div>
                          ) : company.status === 'approved' ? (
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              <span>{t('approved')}</span>
                            </div>
                          ) : company.status === 'verified' ? (
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              <span>{t('verified')}</span>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                              <span className="font-medium text-orange-700">PENDING</span>
                            </div>
                          )}
                        </Badge>

                      </div>
                    </div>



                    {/* Two-Row Banking Layout - Clickable Area */}
                    <div 
                      className="p-6 hover:bg-slate-50/50 transition-colors relative z-10 cursor-pointer" 
                      onClick={() => {
                        // INSTANT client-side navigation using pushState 
                        window.history.pushState({}, '', `/companies/${company.id}`);
                        window.dispatchEvent(new PopStateEvent('popstate'));
                      }}
                    >
                      {/* Row 1: Primary Company Information */}
                      <div className="grid grid-cols-4 gap-6 mb-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                            {t('legalRepresentative')}
                          </label>
                          <div className="text-sm font-medium text-slate-700 px-3 py-2 bg-white border border-slate-200 rounded shadow-sm">
                            {company.representativeFirstName} {company.representativeLastName}
                          </div>
                        </div>
                        
                        <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                            {t('address')}
                          </label>
                          <div className="text-sm text-slate-700 px-3 py-2 bg-white border border-slate-200 rounded shadow-sm">
                            {company.street && (company.civicNumber || company.streetNumber) 
                              ? `${company.street} ${company.civicNumber || company.streetNumber}`
                              : company.street || 'N/A'
                            }
                          </div>
                        </div>
                        
                        <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                            {t('cityProvince')}
                          </label>
                          <div className="text-sm text-slate-700 px-3 py-2 bg-white border border-slate-200 rounded shadow-sm">
                            {company.city && company.province 
                              ? `${company.city}, ${company.province}`
                              : company.city || company.province || 'N/A'
                            }
                          </div>
                        </div>
                        
                        <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                            {t('postalCode')}
                          </label>
                          <div className="text-sm text-slate-700 px-3 py-2 bg-white border border-slate-200 rounded shadow-sm">
                            {company.postalCode || 'N/A'}
                          </div>
                        </div>
                      </div>

                      {/* Row 2: Business Information & Actions */}
                      <div className="grid grid-cols-4 gap-6 items-end">
                        <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                            {t('companyType')}
                          </label>
                          <div className="text-sm text-slate-700 px-3 py-2 bg-white border border-slate-200 rounded shadow-sm">
                            {company.legalForm || 'S.r.l.'}
                          </div>
                        </div>
                        
                        <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                            {t('registrationDate')}
                          </label>
                          <div className="text-sm text-slate-700 px-3 py-2 bg-white border border-slate-200 rounded shadow-sm">
                            {company.createdAt ? 
                              new Date(company.createdAt).toLocaleDateString(currentLanguage === 'it' ? 'it-IT' : 'en-GB', {
                                year: 'numeric',
                                month: '2-digit',
                                day: '2-digit'
                              }) : 
                              'N/A'
                            }
                          </div>
                        </div>
                        
                        <div>
                          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                            {t('activeProjects')}
                          </label>
                          <div className="flex items-center space-x-2 px-3 py-2 bg-white border border-slate-200 rounded shadow-sm">
                            <div className="text-sm font-medium text-slate-700" data-testid={`text-active-projects-${company.id}`}>
                              {company.activeProjects || 0}
                            </div>
                            <div className="text-xs text-slate-500">{t('projects')}</div>
                          </div>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          {/* Last Modified Timestamp - Two Lines */}
                          <div className="text-xs text-slate-500">
                            <div className="flex items-center space-x-1">
                              <Calendar className="w-3 h-3" />
                              <div>
                                <div className="text-slate-500">
                                  {currentLanguage === 'it' ? 'Modificato' : 'Modified'}
                                </div>
                                <div className="font-medium text-slate-600">
                                  {company.updatedAt ? 
                                    new Date(company.updatedAt).toLocaleDateString(currentLanguage === 'it' ? 'it-IT' : 'en-GB', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      year: 'numeric'
                                    }) : 
                                    (company.createdAt ? 
                                      new Date(company.createdAt).toLocaleDateString(currentLanguage === 'it' ? 'it-IT' : 'en-GB', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric'
                                      }) : 
                                      'N/A'
                                    )
                                  }
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <Button 
                            variant="default"
                            size="sm" 
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent parent div click
                              // INSTANT client-side navigation using pushState
                              window.history.pushState({}, '', `/companies/${company.id}`);
                              window.dispatchEvent(new PopStateEvent('popstate'));
                            }}
                          >
                            <Eye className="w-4 h-4 mr-2" />
{t('edit')}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : null}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center space-x-4 bg-white rounded-lg border border-slate-200 shadow-sm p-4">
            <Button
              variant="outline"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="flex items-center"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              {t('previous')}
            </Button>
            
            <span className="text-sm text-slate-600">
              {t('pageXOfY', { current: currentPage.toString(), total: totalPages.toString() })} • {totalCompanies} {t('companies')}
            </span>
            
            <Button
              variant="outline"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="flex items-center"
            >
              {t('next')}
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        )}

        {/* Company Registration Modal */}
        <CompanyRegistrationModal
          open={showCompanyModal}
          onOpenChange={setShowCompanyModal}
          onComplete={() => {
            setShowCompanyModal(false);
            refetch();
          }}
        />


      </div>
    </Layout>
  );
}