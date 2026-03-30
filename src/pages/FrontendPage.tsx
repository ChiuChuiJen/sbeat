import { useState, useEffect, useCallback } from 'react';
import { googleSheetsService } from '../services/googleSheetsService';
import { Plan, Order, Store, Dish } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Trash2, Edit2, ShoppingBag, Clock, User, UtensilsCrossed, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

export default function FrontendPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [userName, setUserName] = useState<string>('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);

  const loadData = useCallback(async (showToast = false) => {
    try {
      if (showToast) setIsLoading(true);
      const data = await googleSheetsService.fetchData();
      setPlans(data.plans);
      setStores(data.stores);
      setDishes(data.dishes);
      
      // If we have a selected plan, filter orders
      if (selectedPlanId) {
        const filteredOrders = data.orders.filter(o => o.planId === selectedPlanId);
        filteredOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setOrders(filteredOrders);
      } else {
        setOrders([]);
      }
      
      if (showToast) toast.success('資料已更新');
    } catch (error) {
      console.error(error);
      if (showToast) toast.error('載入失敗，請確認 Google Sheets 設定');
    } finally {
      setIsLoading(false);
    }
  }, [selectedPlanId]);

  useEffect(() => {
    loadData();
    // Optional: Poll for updates every 30 seconds
    const interval = setInterval(() => loadData(false), 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  const selectedPlan = plans.find(p => p.id === selectedPlanId);
  const selectedStore = stores.find(s => s.id === selectedPlan?.storeId);
  const availableDishes = dishes.filter(d => d.storeId === selectedPlan?.storeId);

  const isPastDeadline = selectedPlan?.deadline ? new Date() > new Date(selectedPlan.deadline) : false;

  const handleQuantityChange = (dishId: string, delta: number) => {
    setQuantities(prev => {
      const current = prev[dishId] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [dishId]: next };
    });
  };

  const calculateTotal = () => {
    if (!selectedPlan) return 0;
    return availableDishes.reduce((total, dish) => {
      return total + (dish.price * (quantities[dish.id] || 0));
    }, 0);
  };

  const handleSubmit = async () => {
    if (!selectedPlanId || !userName.trim()) {
      toast.error('請選擇方案並輸入姓名/代號');
      return;
    }

    const items = availableDishes
      .filter(d => quantities[d.id] > 0)
      .map(d => ({
        dishName: d.name,
        price: d.price,
        quantity: quantities[d.id]
      }));

    if (items.length === 0) {
      toast.error('請至少選擇一項菜色');
      return;
    }

    const totalPrice = calculateTotal();

    try {
      if (editingOrderId) {
        await googleSheetsService.updateOrder(editingOrderId, userName.trim(), items, totalPrice);
        toast.success('訂單已更新');
        setEditingOrderId(null);
      } else {
        await googleSheetsService.addOrder(userName.trim(), selectedPlanId, selectedPlan?.name || '', items, totalPrice);
        toast.success('訂單已送出');
      }
      setQuantities({});
      loadData(); // Refresh data
    } catch (error) {
      console.error(error);
      toast.error('操作失敗');
    }
  };

  const handleEdit = (order: Order) => {
    if (order.userName !== userName.trim()) {
      toast.error('只能修改自己的訂單');
      return;
    }
    setEditingOrderId(order.id);
    const newQuantities: Record<string, number> = {};
    order.items.forEach(item => {
      const dish = availableDishes.find(d => d.name === item.dishName);
      if (dish) {
        newQuantities[dish.id] = item.quantity;
      }
    });
    setQuantities(newQuantities);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (order: Order) => {
    if (order.userName !== userName.trim()) {
      toast.error('只能刪除自己的訂單');
      return;
    }
    if (confirm('確定要刪除此訂單嗎？')) {
      try {
        await googleSheetsService.deleteOrder(order.id);
        toast.success('訂單已刪除');
        if (editingOrderId === order.id) {
          setEditingOrderId(null);
          setQuantities({});
        }
        loadData(); // Refresh data
      } catch (error) {
        console.error(error);
        toast.error('刪除失敗');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f0] font-sans">
      {/* Hero Section */}
      <div className="bg-white border-b border-slate-200 px-4 py-12 sm:py-16 relative">
        <div className="absolute top-4 right-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => loadData(true)} 
            disabled={isLoading}
            className="text-slate-400 hover:text-slate-900"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            重新整理
          </Button>
        </div>
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-orange-100 rounded-full mb-4">
            <UtensilsCrossed className="w-8 h-8 text-orange-600" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 font-serif">
            今日午餐訂購
          </h1>
          {selectedPlan && (
            <div className="flex flex-col items-center justify-center space-y-2 mt-4">
              {selectedPlan.deadline && (
                <div className="flex items-center space-x-2 text-slate-600">
                  <Clock className="w-5 h-5" />
                  <span className="text-lg">
                    結單時間：{format(new Date(selectedPlan.deadline), 'yyyy/MM/dd HH:mm')}
                  </span>
                  {isPastDeadline && (
                    <Badge variant="destructive" className="ml-2 text-sm">已結單</Badge>
                  )}
                </div>
              )}
              {selectedPlan.mealTime && (
                <div className="flex items-center space-x-2 text-slate-600">
                  <UtensilsCrossed className="w-5 h-5" />
                  <span className="text-lg">
                    預計用餐時間：{selectedPlan.mealTime.includes('T') ? format(new Date(selectedPlan.mealTime), 'MM/dd HH:mm') : selectedPlan.mealTime}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 py-8 space-y-8">
        <Card className="border-none shadow-lg rounded-2xl overflow-hidden bg-white">
          <div className="bg-slate-900 p-6 text-white">
            <h2 className="text-2xl font-semibold flex items-center">
              <ShoppingBag className="w-6 h-6 mr-3" />
              {editingOrderId ? '修改訂單' : '開始點餐'}
            </h2>
            <p className="text-slate-400 mt-2">請依序選擇方案、輸入姓名，並挑選您想吃的餐點。</p>
          </div>
          
          <CardContent className="p-6 sm:p-8 space-y-8">
            {/* Step 1 & 2 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <Label className="text-base font-semibold text-slate-700 flex items-center">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-700 text-sm mr-2">1</span>
                  選擇方案
                </Label>
                <Select 
                  value={selectedPlanId || "none"} 
                  onValueChange={(val) => {
                    if (val !== "none") {
                      setSelectedPlanId(val);
                      setQuantities({});
                      setEditingOrderId(null);
                    }
                  }}
                  disabled={editingOrderId !== null}
                >
                  <SelectTrigger className="h-12 text-lg">
                    <SelectValue placeholder="請選擇訂購方案" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none" disabled className="hidden">
                      請選擇訂購方案
                    </SelectItem>
                    {plans.map(plan => {
                      const store = stores.find(s => s.id === plan.storeId);
                      let planInfo = plan.name;
                      if (store) planInfo += ` (${store.name})`;
                      if (plan.deadline) planInfo += ` - 結單: ${format(new Date(plan.deadline), 'MM/dd HH:mm')}`;
                      if (plan.mealTime) planInfo += ` - 用餐: ${plan.mealTime.includes('T') ? format(new Date(plan.mealTime), 'MM/dd HH:mm') : plan.mealTime}`;
                      
                      return (
                        <SelectItem key={plan.id} value={plan.id}>
                          {planInfo}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-3">
                <Label className="text-base font-semibold text-slate-700 flex items-center">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-700 text-sm mr-2">2</span>
                  姓名或代號
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <Input 
                    className="h-12 pl-10 text-lg"
                    placeholder="請輸入您的姓名" 
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    disabled={editingOrderId !== null}
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Step 3 */}
            {selectedPlan && selectedStore && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-semibold text-slate-700 flex items-center">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-700 text-sm mr-2">3</span>
                    選擇菜色 ({selectedStore.name})
                  </Label>
                </div>
                
                <div className="grid gap-4 sm:grid-cols-2">
                  {availableDishes.map(dish => (
                    <div 
                      key={dish.id} 
                      className={`flex items-center justify-between p-4 border-2 rounded-xl transition-all duration-200 ${
                        quantities[dish.id] > 0 
                          ? 'border-orange-500 bg-orange-50/30 shadow-sm' 
                          : 'border-slate-100 bg-white hover:border-slate-200'
                      }`}
                    >
                      <div>
                        <div className="font-semibold text-slate-900 text-lg">{dish.name}</div>
                        <div className="text-orange-600 font-medium">${dish.price}</div>
                      </div>
                      <div className="flex items-center space-x-3 bg-slate-50 p-1 rounded-lg border border-slate-100">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-md hover:bg-white hover:shadow-sm"
                          onClick={() => handleQuantityChange(dish.id, -1)}
                          disabled={!quantities[dish.id] || isPastDeadline}
                        >
                          -
                        </Button>
                        <span className="w-6 text-center font-medium text-slate-900">
                          {quantities[dish.id] || 0}
                        </span>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-md hover:bg-white hover:shadow-sm"
                          onClick={() => handleQuantityChange(dish.id, 1)}
                          disabled={isPastDeadline}
                        >
                          +
                        </Button>
                      </div>
                    </div>
                  ))}
                  {availableDishes.length === 0 && (
                    <div className="col-span-2 text-center py-8 text-slate-500 bg-slate-50 rounded-xl border border-dashed">
                      此店家尚未設定菜色
                    </div>
                  )}
                </div>
                
                <div className="flex flex-col sm:flex-row items-center justify-between pt-6 mt-6 border-t border-slate-100 gap-4">
                  <div className="text-2xl font-bold text-slate-900">
                    總計: <span className="text-orange-600">${calculateTotal()}</span>
                  </div>
                  <div className="flex w-full sm:w-auto space-x-3">
                    {editingOrderId && (
                      <Button 
                        variant="outline" 
                        className="flex-1 sm:flex-none h-12 px-6 rounded-full"
                        onClick={() => {
                          setEditingOrderId(null);
                          setQuantities({});
                        }}
                      >
                        取消修改
                      </Button>
                    )}
                    <Button 
                      className="flex-1 sm:flex-none h-12 px-8 rounded-full bg-slate-900 hover:bg-slate-800 text-white shadow-lg shadow-slate-900/20 transition-all hover:scale-105 active:scale-95"
                      onClick={handleSubmit} 
                      disabled={isPastDeadline || calculateTotal() === 0}
                    >
                      {editingOrderId ? '儲存修改' : '確認送出訂單'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {selectedPlanId && (
          <Card className="border-none shadow-md rounded-2xl overflow-hidden bg-white animate-in fade-in duration-500">
            <CardHeader className="bg-slate-50 border-b border-slate-100">
              <CardTitle className="flex items-center text-xl">
                訂單明細清單
                <Badge variant="secondary" className="ml-3 bg-white">
                  {orders.length} 筆訂單
                </Badge>
              </CardTitle>
              <CardDescription>
                目前 {selectedPlan?.name} 的所有訂購紀錄
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow>
                      <TableHead className="w-[150px] pl-6">姓名/代號</TableHead>
                      <TableHead>訂購內容</TableHead>
                      <TableHead className="w-[100px] text-right">總價</TableHead>
                      <TableHead className="w-[150px]">時間</TableHead>
                      <TableHead className="w-[100px] text-right pr-6">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-slate-500 py-12">
                          <div className="flex flex-col items-center justify-center space-y-3">
                            <ShoppingBag className="w-12 h-12 text-slate-200" />
                            <p>目前還沒有人點餐喔！</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      orders.map(order => {
                        const isOwner = order.userName === userName.trim() && userName.trim() !== '';
                        return (
                          <TableRow 
                            key={order.id} 
                            className={`transition-colors ${isOwner ? 'bg-orange-50/40 hover:bg-orange-50/60' : 'hover:bg-slate-50'}`}
                          >
                            <TableCell className="font-medium pl-6">
                              <div className="flex items-center">
                                {order.userName}
                                {isOwner && <Badge variant="outline" className="ml-2 text-xs border-orange-200 text-orange-700">你的訂單</Badge>}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-2">
                                {order.items.map((item, idx) => (
                                  <Badge key={idx} variant="secondary" className="bg-white border-slate-200 font-normal">
                                    {item.dishName} <span className="text-slate-400 ml-1">x{item.quantity}</span>
                                  </Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-medium text-orange-600">
                              ${order.totalPrice}
                            </TableCell>
                            <TableCell className="text-sm text-slate-500">
                              {format(new Date(order.createdAt), 'MM/dd HH:mm')}
                            </TableCell>
                            <TableCell className="text-right pr-6">
                              <div className="flex justify-end space-x-1">
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  className={`h-8 w-8 ${isOwner ? 'text-slate-700' : 'text-slate-300'}`}
                                  disabled={!isOwner || isPastDeadline}
                                  onClick={() => handleEdit(order)}
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  className={`h-8 w-8 ${isOwner ? 'text-red-500 hover:text-red-600 hover:bg-red-50' : 'text-slate-300'}`}
                                  disabled={!isOwner || isPastDeadline}
                                  onClick={() => handleDelete(order)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="text-center pt-12 pb-8">
          <a href="/admin" className="inline-flex items-center text-sm font-medium text-slate-400 hover:text-slate-900 transition-colors">
            進入後台管理系統 →
          </a>
        </div>
      </div>
    </div>
  );
}
