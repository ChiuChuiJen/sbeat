import React, { useState, useEffect, useCallback } from 'react';
import { googleSheetsService } from '../services/googleSheetsService';
import { Plan, Order, Dish, Store } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Trash2, Edit2, Plus, Store as StoreIcon, Utensils, CalendarDays, Settings, LogOut, ShoppingBag, Clock, RefreshCw } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

export default function BackendPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [plans, setPlans] = useState<Plan[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // Store Management
  const [newStoreName, setNewStoreName] = useState('');
  
  // Dish Management
  const [newDishName, setNewDishName] = useState('');
  const [newDishPrice, setNewDishPrice] = useState('');
  const [selectedStoreForDish, setSelectedStoreForDish] = useState('');

  // Plan Management
  const [newPlanName, setNewPlanName] = useState('');
  const [selectedStoreForPlan, setSelectedStoreForPlan] = useState('');
  const [newPlanDeadlineDate, setNewPlanDeadlineDate] = useState('');
  const [newPlanDeadlineTime, setNewPlanDeadlineTime] = useState('');
  const [newPlanMealDate, setNewPlanMealDate] = useState('');
  const [newPlanMealTime, setNewPlanMealTime] = useState('');

  const loadData = useCallback(async (showToast = false) => {
    try {
      if (showToast) setIsLoading(true);
      const data = await googleSheetsService.fetchData();
      setPlans(data.plans);
      setStores(data.stores);
      setDishes(data.dishes);
      
      const fetchedOrders = data.orders;
      fetchedOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setOrders(fetchedOrders);
      
      if (showToast) toast.success('資料已更新');
    } catch (error) {
      console.error(error);
      if (showToast) toast.error('載入失敗');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated, loadData]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '0830') {
      setIsAuthenticated(true);
      toast.success('登入成功');
    } else {
      toast.error('密碼錯誤');
    }
  };

  // --- Store Handlers ---
  const handleCreateStore = async () => {
    if (!newStoreName.trim()) {
      toast.error('請輸入店家名稱');
      return;
    }
    try {
      await googleSheetsService.addStore(newStoreName.trim());
      toast.success('店家建立成功');
      setNewStoreName('');
      loadData();
    } catch (error) {
      console.error(error);
      toast.error('建立失敗');
    }
  };

  const handleDeleteStore = async (id: string) => {
    if (confirm('確定要刪除此店家嗎？相關的菜色與方案可能會受到影響。')) {
      try {
        await googleSheetsService.deleteStore(id);
        toast.success('店家已刪除');
        loadData();
      } catch (error) {
        console.error(error);
        toast.error('刪除失敗');
      }
    }
  };

  // --- Dish Handlers ---
  const handleCreateDish = async () => {
    if (!selectedStoreForDish) {
      toast.error('請選擇所屬店家');
      return;
    }
    if (!newDishName.trim() || !newDishPrice) {
      toast.error('請輸入菜色名稱與價格');
      return;
    }
    try {
      await googleSheetsService.addDish(selectedStoreForDish, newDishName.trim(), Number(newDishPrice));
      toast.success('菜色新增成功');
      setNewDishName('');
      setNewDishPrice('');
      loadData();
    } catch (error) {
      console.error(error);
      toast.error('新增失敗');
    }
  };

  const handleDeleteDish = async (id: string) => {
    if (confirm('確定要刪除此菜色嗎？')) {
      try {
        await googleSheetsService.deleteDish(id);
        toast.success('菜色已刪除');
        loadData();
      } catch (error) {
        console.error(error);
        toast.error('刪除失敗');
      }
    }
  };

  // --- Plan Handlers ---
  const handleCreatePlan = async () => {
    if (!newPlanName.trim() || !selectedStoreForPlan) {
      toast.error('請輸入方案名稱並選擇店家');
      return;
    }
    
    let deadlineStr = '';
    if (newPlanDeadlineDate && newPlanDeadlineTime) {
      deadlineStr = new Date(`${newPlanDeadlineDate}T${newPlanDeadlineTime}:00`).toISOString();
    }

    let mealTimeStr = newPlanMealTime.trim();
    if (newPlanMealDate && newPlanMealTime) {
      mealTimeStr = new Date(`${newPlanMealDate}T${newPlanMealTime}:00`).toISOString();
    }

    try {
      await googleSheetsService.addPlan(newPlanName.trim(), selectedStoreForPlan, deadlineStr, mealTimeStr);
      toast.success('方案建立成功');
      setNewPlanName('');
      setSelectedStoreForPlan('');
      setNewPlanDeadlineDate('');
      setNewPlanDeadlineTime('');
      setNewPlanMealDate('');
      setNewPlanMealTime('');
      loadData();
    } catch (error) {
      console.error(error);
      toast.error('建立失敗');
    }
  };

  const handleDeletePlan = async (id: string) => {
    if (confirm('確定要刪除此方案嗎？相關訂單將保留。')) {
      try {
        await googleSheetsService.deletePlan(id);
        toast.success('方案已刪除');
        loadData();
      } catch (error) {
        console.error(error);
        toast.error('刪除失敗');
      }
    }
  };

  // --- Orders ---
  const handleEditOrder = async (order: Order) => {
    const newName = prompt('請輸入新的姓名/代號：', order.userName);
    if (newName !== null && newName.trim() !== '') {
      try {
        await googleSheetsService.updateOrder(order.id, newName.trim(), order.items, order.totalPrice);
        toast.success('訂單已更新');
        loadData();
      } catch (error) {
        console.error(error);
        toast.error('更新失敗');
      }
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (confirm('確定要刪除此訂單嗎？（後台強制刪除）')) {
      try {
        await googleSheetsService.deleteOrder(id);
        toast.success('訂單已刪除');
        loadData();
      } catch (error) {
        console.error(error);
        toast.error('刪除失敗');
      }
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4 font-sans">
        <Card className="w-full max-w-md border-none shadow-2xl bg-white/10 backdrop-blur-lg text-white">
          <CardHeader className="space-y-3 pb-8">
            <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Settings className="w-6 h-6 text-white" />
            </div>
            <CardTitle className="text-center text-2xl font-bold tracking-tight">後台管理登入</CardTitle>
            <CardDescription className="text-center text-slate-300">請輸入管理員密碼以繼續</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Input 
                  id="password" 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  placeholder="••••"
                  className="h-12 text-center text-lg bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus-visible:ring-orange-500"
                />
              </div>
              <Button type="submit" className="w-full h-12 bg-orange-500 hover:bg-orange-600 text-white font-medium text-lg">
                登入系統
              </Button>
              <div className="text-center pt-2">
                <a href="/" className="text-sm text-slate-400 hover:text-white transition-colors">
                  ← 返回前台點餐頁面
                </a>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-12">
      {/* Header */}
      <header className="bg-slate-900 text-white sticky top-0 z-10 shadow-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2 md:space-x-4">
            <div className="bg-orange-500 p-2 rounded-lg hidden sm:block">
              <Settings className="w-5 h-5" />
            </div>
            <h1 className="text-lg md:text-xl font-bold tracking-tight">後台管理</h1>
            <div className="w-px h-6 bg-slate-700 mx-1 md:mx-2"></div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => loadData(true)} 
              disabled={isLoading}
              className="text-slate-300 hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              重新整理
            </Button>
            <a href="/" className="inline-flex items-center text-sm text-slate-300 hover:text-white transition-colors bg-slate-800 px-3 py-1.5 rounded-md">
              前往前台 →
            </a>
          </div>
          <Button variant="ghost" className="text-slate-300 hover:text-white hover:bg-slate-800 px-2 md:px-4" onClick={() => setIsAuthenticated(false)}>
            <LogOut className="w-4 h-4 md:mr-2" />
            <span className="hidden md:inline">登出</span>
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 py-8">
        <Tabs defaultValue="orders" className="space-y-8">
          <TabsList className="bg-white border shadow-sm p-1 h-auto flex flex-wrap gap-1">
            <TabsTrigger value="orders" className="data-[state=active]:bg-slate-900 data-[state=active]:text-white py-2.5 px-4">
              <ShoppingBag className="w-4 h-4 mr-2" />
              訂單管理
            </TabsTrigger>
            <TabsTrigger value="plans" className="data-[state=active]:bg-slate-900 data-[state=active]:text-white py-2.5 px-4">
              <CalendarDays className="w-4 h-4 mr-2" />
              方案設定
            </TabsTrigger>
            <TabsTrigger value="stores" className="data-[state=active]:bg-slate-900 data-[state=active]:text-white py-2.5 px-4">
              <StoreIcon className="w-4 h-4 mr-2" />
              店家與菜單
            </TabsTrigger>
          </TabsList>

          {/* Orders Tab */}
          <TabsContent value="orders" className="space-y-6 animate-in fade-in duration-500">
            <Card className="border-none shadow-md">
              <CardHeader className="bg-white border-b flex flex-row items-center justify-between py-5">
                <div>
                  <CardTitle className="text-xl">所有訂單總覽</CardTitle>
                  <CardDescription>即時同步前台的所有訂購紀錄</CardDescription>
                </div>
                <Badge variant="secondary" className="bg-orange-100 text-orange-700 hover:bg-orange-100 text-sm px-3 py-1">
                  共 {orders.length} 筆
                </Badge>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead className="pl-6">方案</TableHead>
                        <TableHead>姓名</TableHead>
                        <TableHead>訂購內容</TableHead>
                        <TableHead className="text-right">總價</TableHead>
                        <TableHead>時間</TableHead>
                        <TableHead className="text-right pr-6">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-slate-500 py-12">
                            尚無訂單資料
                          </TableCell>
                        </TableRow>
                      ) : (
                        orders.map(order => (
                          <TableRow key={order.id} className="hover:bg-slate-50/50">
                            <TableCell className="font-medium pl-6">{order.planName}</TableCell>
                            <TableCell>{order.userName}</TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {order.items.map((item, idx) => (
                                  <Badge key={idx} variant="outline" className="font-normal bg-white">
                                    {item.dishName} x{item.quantity}
                                  </Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-medium text-orange-600">${order.totalPrice}</TableCell>
                            <TableCell className="text-sm text-slate-500">
                              {format(new Date(order.createdAt), 'MM/dd HH:mm')}
                            </TableCell>
                            <TableCell className="text-right pr-6">
                              <div className="flex justify-end space-x-1">
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  className="h-8 w-8 text-slate-500 hover:text-slate-900"
                                  onClick={() => handleEditOrder(order)}
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                                  onClick={() => handleDeleteOrder(order.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Plans Tab */}
          <TabsContent value="plans" className="space-y-6 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-1 border-none shadow-md h-fit">
                <CardHeader className="bg-slate-900 text-white rounded-t-xl">
                  <CardTitle className="text-lg flex items-center">
                    <Plus className="w-5 h-5 mr-2" />
                    建立新方案
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-2">
                    <Label>方案名稱</Label>
                    <Input 
                      placeholder="例如：週三午餐、部門聚餐" 
                      value={newPlanName} 
                      onChange={(e) => setNewPlanName(e.target.value)} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>選擇配合店家</Label>
                    <Select value={selectedStoreForPlan || "none"} onValueChange={(val) => { if (val !== "none") setSelectedStoreForPlan(val); }}>
                      <SelectTrigger>
                        <SelectValue placeholder="請選擇店家" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none" disabled className="hidden">
                          請選擇店家
                        </SelectItem>
                        {stores.map(store => (
                          <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                        ))}
                        {stores.length === 0 && (
                          <SelectItem value="no-store" disabled>請先建立店家</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>結單日期</Label>
                      <Input 
                        type="date" 
                        value={newPlanDeadlineDate} 
                        onChange={(e) => setNewPlanDeadlineDate(e.target.value)} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>結單時間</Label>
                      <Input 
                        type="time" 
                        value={newPlanDeadlineTime} 
                        onChange={(e) => setNewPlanDeadlineTime(e.target.value)} 
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>用餐日期</Label>
                      <Input 
                        type="date" 
                        value={newPlanMealDate} 
                        onChange={(e) => setNewPlanMealDate(e.target.value)} 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>用餐時間</Label>
                      <Input 
                        type="time" 
                        value={newPlanMealTime} 
                        onChange={(e) => setNewPlanMealTime(e.target.value)} 
                      />
                    </div>
                  </div>
                  <Button onClick={handleCreatePlan} className="w-full bg-slate-900 hover:bg-slate-800">
                    建立方案
                  </Button>
                </CardContent>
              </Card>

              <Card className="lg:col-span-2 border-none shadow-md">
                <CardHeader className="border-b">
                  <CardTitle className="text-xl">現有方案列表</CardTitle>
                  <CardDescription>前台可供選擇的訂購方案</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <ScrollArea className="h-[500px]">
                    <div className="p-6 grid gap-4">
                      {plans.map(plan => {
                        const store = stores.find(s => s.id === plan.storeId);
                        return (
                          <div key={plan.id} className="flex items-center justify-between p-4 border rounded-xl bg-white hover:border-slate-300 transition-colors">
                            <div className="flex items-center space-x-4">
                              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                                <CalendarDays className="w-5 h-5 text-orange-600" />
                              </div>
                              <div>
                                <h3 className="font-bold text-lg text-slate-900">{plan.name}</h3>
                                <p className="text-sm text-slate-500 flex items-center mt-1">
                                  <StoreIcon className="w-3 h-3 mr-1" />
                                  配合店家：{store ? store.name : <span className="text-red-400">店家已刪除</span>}
                                </p>
                                {(plan.deadline || plan.mealTime) && (
                                  <div className="flex items-center space-x-3 mt-2 text-xs text-slate-500">
                                    {plan.deadline && (
                                      <span className="flex items-center">
                                        <Clock className="w-3 h-3 mr-1" />
                                        結單: {format(new Date(plan.deadline), 'MM/dd HH:mm')}
                                      </span>
                                    )}
                                    {plan.mealTime && (
                                      <span className="flex items-center">
                                        <Utensils className="w-3 h-3 mr-1" />
                                        用餐: {plan.mealTime.includes('T') ? format(new Date(plan.mealTime), 'MM/dd HH:mm') : plan.mealTime}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                            <Button variant="ghost" size="icon" className="text-red-500 hover:bg-red-50" onClick={() => handleDeletePlan(plan.id)}>
                              <Trash2 className="w-5 h-5" />
                            </Button>
                          </div>
                        );
                      })}
                      {plans.length === 0 && (
                        <div className="text-center py-12 text-slate-500 border-2 border-dashed rounded-xl">
                          尚無方案，請先從左側建立
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Stores & Dishes Tab */}
          <TabsContent value="stores" className="space-y-6 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Stores */}
              <Card className="border-none shadow-md">
                <CardHeader className="bg-slate-900 text-white rounded-t-xl flex flex-row items-center justify-between py-4">
                  <CardTitle className="text-lg flex items-center">
                    <StoreIcon className="w-5 h-5 mr-2" />
                    店家管理
                  </CardTitle>
                  <Badge variant="secondary" className="bg-white/20 text-white hover:bg-white/30 border-none">
                    {stores.length} 間
                  </Badge>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="flex space-x-2">
                    <Input 
                      placeholder="輸入新店家名稱..." 
                      value={newStoreName} 
                      onChange={(e) => setNewStoreName(e.target.value)} 
                      className="flex-1"
                    />
                    <Button onClick={handleCreateStore} className="bg-slate-900 hover:bg-slate-800">新增</Button>
                  </div>
                  
                  <ScrollArea className="h-[400px] pr-4">
                    <div className="space-y-3">
                      {stores.map(store => {
                        const storeDishesCount = dishes.filter(d => d.storeId === store.id).length;
                        return (
                          <div key={store.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50">
                            <div>
                              <div className="font-medium">{store.name}</div>
                              <div className="text-xs text-slate-500 mt-1">{storeDishesCount} 道菜色</div>
                            </div>
                            <Button variant="ghost" size="icon" className="text-red-500 hover:bg-red-50 h-8 w-8" onClick={() => handleDeleteStore(store.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        );
                      })}
                      {stores.length === 0 && (
                        <div className="text-center py-8 text-slate-500 text-sm">尚無店家</div>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* Dishes */}
              <Card className="border-none shadow-md">
                <CardHeader className="bg-orange-500 text-white rounded-t-xl flex flex-row items-center justify-between py-4">
                  <CardTitle className="text-lg flex items-center">
                    <Utensils className="w-5 h-5 mr-2" />
                    菜單管理
                  </CardTitle>
                  <Badge variant="secondary" className="bg-white/20 text-white hover:bg-white/30 border-none">
                    {dishes.length} 道
                  </Badge>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="space-y-4 p-4 bg-orange-50/50 rounded-xl border border-orange-100">
                    <div className="font-medium text-sm text-orange-800 mb-2">新增菜色</div>
                    <Select value={selectedStoreForDish || "none"} onValueChange={(val) => { if (val !== "none") setSelectedStoreForDish(val); }}>
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="1. 選擇所屬店家" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none" disabled className="hidden">
                          1. 選擇所屬店家
                        </SelectItem>
                        {stores.map(store => (
                          <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>
                        ))}
                        {stores.length === 0 && (
                          <SelectItem value="no-store" disabled>請先建立店家</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <div className="flex space-x-2">
                      <Input 
                        placeholder="2. 菜色名稱" 
                        value={newDishName} 
                        onChange={(e) => setNewDishName(e.target.value)} 
                        className="flex-[2] bg-white"
                      />
                      <Input 
                        type="number" 
                        placeholder="3. 價格" 
                        value={newDishPrice} 
                        onChange={(e) => setNewDishPrice(e.target.value)} 
                        className="flex-1 bg-white"
                      />
                      <Button onClick={handleCreateDish} className="bg-orange-600 hover:bg-orange-700">新增</Button>
                    </div>
                  </div>

                  <ScrollArea className="h-[300px] pr-4">
                    <div className="space-y-4">
                      {stores.map(store => {
                        const storeDishes = dishes.filter(d => d.storeId === store.id);
                        if (storeDishes.length === 0) return null;
                        return (
                          <div key={store.id} className="space-y-2">
                            <div className="text-sm font-bold text-slate-700 sticky top-0 bg-white py-1 border-b">
                              {store.name}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {storeDishes.map(dish => (
                                <div key={dish.id} className="flex items-center justify-between p-2 border rounded bg-white text-sm">
                                  <div className="truncate pr-2">
                                    <span>{dish.name}</span>
                                    <span className="text-orange-600 ml-2 font-medium">${dish.price}</span>
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-red-400 hover:text-red-600" onClick={() => handleDeleteDish(dish.id)}>
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                      {dishes.length === 0 && (
                        <div className="text-center py-8 text-slate-500 text-sm">尚無菜色</div>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

        </Tabs>
      </main>
    </div>
  );
}
