import { useState } from 'react';
import { Layout } from '@/components/Layout';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Plus, User, Clock, AlertCircle, CheckCircle, Mail, FileText } from 'lucide-react';

export function MyCommunication() {
  const { t } = useLanguage();

  // Demo data for communications
  const [communications] = useState([
    {
      id: 1,
      type: 'message',
      title: 'Documentation Missing for Eco Farm Italia',
      from: 'Certification Team',
      fromRole: 'certification',
      message: 'Please provide the soil analysis report for the Carbon Farming project.',
      projectName: 'Sustainable Vineyard CO2 Capture',
      companyName: 'Eco Farm Italia',
      status: 'unread',
      priority: 'high',
      createdAt: '2025-08-14T09:30:00Z',
      requiresAction: true,
    },
    {
      id: 2,
      type: 'request',
      title: 'Project Approval Request',
      from: 'Admin Team',
      fromRole: 'admin',
      message: 'Your project "Solar Plant Lazio" has been approved for certification.',
      projectName: 'Solar Plant Lazio',
      companyName: 'Verde Energy SRL',
      status: 'read',
      priority: 'medium',
      createdAt: '2025-08-13T14:15:00Z',
      requiresAction: false,
    },
    {
      id: 3,
      type: 'reminder',
      title: 'Monthly Report Due',
      from: 'System',
      fromRole: 'system',
      message: 'Monthly CO2 monitoring report for all active projects is due in 3 days.',
      projectName: null,
      companyName: null,
      status: 'read',
      priority: 'medium',
      createdAt: '2025-08-12T10:00:00Z',
      requiresAction: true,
    },
    {
      id: 4,
      type: 'update',
      title: 'New Certification Guidelines',
      from: 'Certification Team',
      fromRole: 'certification',
      message: 'Updated guidelines for Carbon Farming projects are now available.',
      projectName: null,
      companyName: null,
      status: 'unread',
      priority: 'low',
      createdAt: '2025-08-11T16:45:00Z',
      requiresAction: false,
    }
  ]);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'message': return MessageSquare;
      case 'request': return FileText;
      case 'reminder': return AlertCircle;
      case 'update': return CheckCircle;
      default: return MessageSquare;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  const getFromRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'Administration';
      case 'certification': return 'Certification Body';
      case 'system': return 'System';
      default: return 'Team';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return 'Yesterday';
    return `${diffInDays} days ago`;
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              {t('myCommunication')}
            </h1>
            <p className="text-slate-600 mt-2">
              Messages and updates from administration and certification teams
            </p>
          </div>
          <Button className="bg-fagri-600 hover:bg-fagri-700">
            <Plus className="w-4 h-4 mr-2" />
            New Message
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-white border-l-4 border-l-red-500 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-red-700">Urgent</p>
                  <p className="text-xl font-bold text-red-900">
                    {communications.filter(c => c.priority === 'high' && c.requiresAction).length}
                  </p>
                </div>
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-blue-500 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700">Unread</p>
                  <p className="text-xl font-bold text-blue-900">
                    {communications.filter(c => c.status === 'unread').length}
                  </p>
                </div>
                <Mail className="w-8 h-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-orange-500 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-700">Action Required</p>
                  <p className="text-xl font-bold text-orange-900">
                    {communications.filter(c => c.requiresAction).length}
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-l-4 border-l-emerald-500 shadow-lg">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700">Total Messages</p>
                  <p className="text-xl font-bold text-green-900">{communications.length}</p>
                </div>
                <MessageSquare className="w-8 h-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Communications List */}
        <div className="space-y-4">
          {communications.map((comm) => {
            const TypeIcon = getTypeIcon(comm.type);
            return (
              <Card key={comm.id} className={`bg-white border-l-4 shadow-lg hover:shadow-xl transition-shadow ${
                comm.status === 'unread' ? 'border-l-blue-500' : 'border-l-slate-300'
              }`}>
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-fagri-50 rounded-lg flex items-center justify-center">
                        <TypeIcon className="w-5 h-5 text-fagri-600" />
                      </div>
                      <div>
                        <CardTitle className="text-lg font-semibold flex items-center gap-2">
                          {comm.title}
                          {comm.status === 'unread' && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          )}
                        </CardTitle>
                        <div className="flex items-center space-x-4 text-sm text-slate-500 mt-1">
                          <div className="flex items-center">
                            <User className="w-4 h-4 mr-1" />
                            {comm.from} ({getFromRoleLabel(comm.fromRole)})
                          </div>
                          <div className="flex items-center">
                            <Clock className="w-4 h-4 mr-1" />
                            {formatTimeAgo(comm.createdAt)}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className={getPriorityColor(comm.priority)}>
                        {comm.priority}
                      </Badge>
                      {comm.requiresAction && (
                        <Badge className="bg-orange-100 text-orange-800">
                          Action Required
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <p className="text-slate-700">{comm.message}</p>
                  
                  {(comm.projectName || comm.companyName) && (
                    <div className="flex flex-wrap gap-4 text-sm text-slate-600 pt-2 border-t border-slate-100">
                      {comm.companyName && (
                        <div>
                          <span className="font-medium">Company:</span> {comm.companyName}
                        </div>
                      )}
                      {comm.projectName && (
                        <div>
                          <span className="font-medium">Project:</span> {comm.projectName}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex space-x-2 pt-4">
                    <Button variant="outline" size="sm">
                      Reply
                    </Button>
                    {comm.requiresAction && (
                      <Button size="sm" className="bg-fagri-600 hover:bg-fagri-700">
                        Take Action
                      </Button>
                    )}
                    {comm.status === 'unread' && (
                      <Button variant="ghost" size="sm">
                        Mark as Read
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Empty State */}
        {communications.length === 0 && (
          <Card className="bg-white border-dashed border-2 border-slate-200 shadow-lg">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="w-12 h-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No messages yet
              </h3>
              <p className="text-gray-500 mb-4 text-center max-w-md">
                Communication with administration and certification teams will appear here
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}