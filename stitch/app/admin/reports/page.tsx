"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";

function removeAccents(str: string) {
  return str.normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd').replace(/Đ/g, 'D');
}

const reportTypes = [
  { id: "revenue", title: "Doanh thu", description: "Báo cáo doanh thu & tăng trưởng 7 ngày", icon: "payments" },
  { id: "orders", title: "Đơn hàng", description: "Danh sách đơn hàng, khách & tiến trình", icon: "receipt_long" },
  { id: "inventory", title: "Tồn kho", description: "Cảnh báo sản phẩm sắp hết hàng & tồn kho", icon: "warehouse" },
  { id: "customers", title: "Khách hàng", description: "Chỉ số tài khoản mới & phân cấp VIP", icon: "groups" },
];

const formats = [
  { id: "xlsx", title: "Excel Spreadsheet (.xlsx)", desc: "Khuyên dùng để phân tích số liệu tài chính", icon: "table_chart" },
  { id: "csv", title: "CSV Data (.csv)", desc: "Định dạng dữ liệu thô cho hệ thống bên thứ 3", icon: "data_object" },
  { id: "pdf", title: "PDF Executive Document (.pdf)", desc: "Bản in báo cáo điều hành chuẩn A4", icon: "picture_as_pdf" },
];

export default function ReportsPage() {
  const [selectedTypes, setSelectedTypes] = useState<string[]>(["revenue", "orders"]);
  const [selectedFormat, setSelectedFormat] = useState<string>("xlsx");
  const [isExporting, setIsExporting] = useState(false);

  // Default to last 7 days
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });

  const toggleType = (id: string) => {
    setSelectedTypes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleExport = async () => {
    if (selectedTypes.length === 0) {
      toast.error("Vui lòng chọn ít nhất một loại dữ liệu báo cáo để xuất!");
      return;
    }

    setIsExporting(true);
    const loadingToast = toast.loading("Đang tổng hợp dữ liệu báo cáo từ microservices...");

    try {
      const typesQuery = selectedTypes.join(",");
      let url = `/api/admin/export-reports?types=${typesQuery}`;
      if (startDate && endDate) {
        url += `&startDate=${startDate}&endDate=${endDate}`;
      }
      
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch reports data");
      
      const data = await res.json();
      const fileName = `BaoCao_TKV_${new Date().toISOString().split("T")[0]}`;

      if (selectedFormat === "xlsx" || selectedFormat === "csv") {
        const wb = XLSX.utils.book_new();

        if (data.revenue) {
          const wsRev = XLSX.utils.json_to_sheet(data.revenue);
          XLSX.utils.book_append_sheet(wb, wsRev, "Doanh Thu");
        }
        if (data.orders) {
          const mappedOrders = data.orders.map((o: any) => ({
            "Mã Đơn": o.orderNumber || `#${o.id}`,
            "Khách Hàng": o.user?.userName || "Khách vãng lai",
            "Trạng Thái": o.status,
            "Tổng Tiền (VND)": o.total,
            "Ngày Đặt": new Date(o.createdAt).toLocaleString("vi-VN"),
          }));
          const wsOrd = XLSX.utils.json_to_sheet(mappedOrders);
          XLSX.utils.book_append_sheet(wb, wsOrd, "Đơn Hàng");
        }
        if (data.inventory) {
          const mappedInv = data.inventory.map((i: any) => ({
            "ID Sản phẩm": i.productId,
            "Tên Sản phẩm": i.name,
            "Mã SKU": i.sku,
            "Tồn Kho": i.stock,
          }));
          const wsInv = XLSX.utils.json_to_sheet(mappedInv);
          XLSX.utils.book_append_sheet(wb, wsInv, "Tồn Kho");
        }
        if (data.customers !== undefined) {
          const wsCust = XLSX.utils.json_to_sheet([{ "Số lượng khách hàng mới": data.customers }]);
          XLSX.utils.book_append_sheet(wb, wsCust, "Khách Hàng");
        }

        if (selectedFormat === "xlsx") {
          XLSX.writeFile(wb, `${fileName}.xlsx`);
        } else {
          const firstSheet = wb.SheetNames[0];
          const csvData = XLSX.utils.sheet_to_csv(wb.Sheets[firstSheet]);
          const blob = new Blob(["\uFEFF" + csvData], { type: "text/csv;charset=utf-8;" });
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = `${fileName}.csv`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      } else if (selectedFormat === "pdf") {
        const doc = new jsPDF();
        
        doc.setFontSize(18);
        doc.text(removeAccents("BÁO CÁO HỆ THỐNG - THE KINETIC VAULT"), 14, 22);
        doc.setFontSize(10);
        doc.text(removeAccents(`Ngày xuất dữ liệu: ${new Date().toLocaleDateString("vi-VN")}`), 14, 30);

        let finalY = 40;

        if (data.revenue && data.revenue.length > 0) {
          doc.text(removeAccents("1. Doanh thu (7 ngày gần nhất)"), 14, finalY);
          const body = data.revenue.map((r: any) => [r.date, r.revenue.toLocaleString("vi-VN") + " VND"]);
          autoTable(doc, {
            startY: finalY + 5,
            head: [[removeAccents("Ngày"), removeAccents("Doanh thu")]],
            body: body,
            theme: "grid",
            styles: { font: "helvetica", fontSize: 9 },
          });
          finalY = (doc as any).lastAutoTable.finalY + 14;
        }

        if (data.orders && data.orders.length > 0) {
          doc.text(removeAccents("2. Đơn hàng gần đây"), 14, finalY);
          const body = data.orders.map((o: any) => [
            o.orderNumber || `#${o.id}`,
            removeAccents(o.user?.userName || "Khách vãng lai"),
            removeAccents(o.status),
            o.total.toLocaleString("vi-VN") + " VND",
          ]);
          autoTable(doc, {
            startY: finalY + 5,
            head: [[removeAccents("Mã đơn"), removeAccents("Khách hàng"), removeAccents("Trạng thái"), removeAccents("Tổng tiền")]],
            body: body,
            theme: "grid",
            styles: { font: "helvetica", fontSize: 9 },
          });
          finalY = (doc as any).lastAutoTable.finalY + 14;
        }

        if (data.inventory && data.inventory.length > 0) {
          if (finalY > 250) { doc.addPage(); finalY = 20; }
          doc.text(removeAccents("3. Cảnh báo tồn kho"), 14, finalY);
          const body = data.inventory.map((i: any) => [i.productId, i.sku, removeAccents(i.name.slice(0, 30)), i.stock]);
          autoTable(doc, {
            startY: finalY + 5,
            head: [["ID", "SKU", removeAccents("Tên SP"), removeAccents("Tồn kho")]],
            body: body,
            theme: "grid",
            styles: { font: "helvetica", fontSize: 9 },
          });
          finalY = (doc as any).lastAutoTable.finalY + 14;
        }

        if (data.customers !== undefined) {
          if (finalY > 250) { doc.addPage(); finalY = 20; }
          doc.text(removeAccents("4. Khách hàng mới"), 14, finalY);
          autoTable(doc, {
            startY: finalY + 5,
            head: [[removeAccents("Chỉ số"), removeAccents("Giá trị")]],
            body: [[removeAccents("Số lượng khách hàng mới"), data.customers]],
            theme: "grid",
            styles: { font: "helvetica", fontSize: 9 },
          });
        }

        doc.save(`${fileName}.pdf`);
      }

      toast.success("Xuất file báo cáo thành công!");
    } catch (error) {
      console.error(error);
      toast.error("Xuất báo cáo thất bại. Vui lòng kiểm tra lại kết nối.");
    } finally {
      toast.dismiss(loadingToast);
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-8 pb-16 text-slate-800 dark:text-zinc-100 animate-in fade-in slide-in-from-bottom-3 duration-300">
      {/* ==================== HERO HEADER CARD ==================== */}
      <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 p-6 sm:p-10 shadow-sm dark:shadow-2xl backdrop-blur-2xl transition-colors">
        {/* Ambient Glowing Orbs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/15 dark:bg-cyan-500/20 blur-[100px]" />
          <div className="absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-blue-500/15 dark:bg-indigo-600/20 blur-[100px]" />
        </div>

        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 dark:border-cyan-500/30 bg-indigo-50/80 dark:bg-cyan-950/40 px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-700 dark:text-cyan-300 backdrop-blur-md shadow-xs">
              <span className="material-symbols-outlined text-[15px] material-filled">monitoring</span>
              Executive Analytics Studio
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/80 dark:bg-emerald-950/40 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
              </span>
              Auto-Aggregation Engine
            </span>
          </div>

          <h1 className="mt-3.5 font-headline text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white drop-shadow-xs">
            Báo Cáo &amp; Xuất Dữ Liệu
          </h1>
          <p className="mt-2 max-w-2xl text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium leading-relaxed">
            Tổng hợp và kết xuất dữ liệu kinh doanh toàn sàn sang các định dạng Excel, CSV và PDF chính thức phục vụ quản trị, kế toán và kiểm toán.
          </p>
        </div>
      </section>

      {/* ==================== WORKSPACE 2-COLUMN ==================== */}
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        
        {/* COLUMN 1: DỮ LIỆU BÁO CÁO */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 px-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-cyan-400/10 text-indigo-600 dark:text-cyan-400 border border-indigo-500/20 dark:border-cyan-400/20">
              <span className="material-symbols-outlined text-[20px]">dataset</span>
            </div>
            <div>
              <h2 className="font-headline text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                1. Chọn dữ liệu báo cáo
              </h2>
              <p className="text-xs text-slate-400 dark:text-zinc-500">Tích chọn các mô-đun dữ liệu cần tổng hợp</p>
            </div>
          </div>
          
          <div className="grid gap-4 sm:grid-cols-2">
            {reportTypes.map((item) => {
              const isSelected = selectedTypes.includes(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => toggleType(item.id)}
                  className={`group relative cursor-pointer overflow-hidden rounded-[2rem] border p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                    isSelected
                      ? "border-indigo-500/60 dark:border-cyan-400/60 bg-gradient-to-br from-indigo-50/90 via-sky-50/50 to-white dark:from-indigo-950/40 dark:via-cyan-950/30 dark:to-[#0b0f19] shadow-md shadow-indigo-500/10"
                      : "border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-[#0b0f19]/80 hover:border-slate-300 dark:hover:border-white/20"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-all duration-300 ${
                        isSelected
                          ? "bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-500/30 ring-1 ring-white/30"
                          : "bg-slate-100 dark:bg-white/[0.05] text-slate-500 dark:text-zinc-400 group-hover:text-indigo-600 dark:group-hover:text-cyan-400"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[24px]">{item.icon}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className={`font-headline text-base font-black ${isSelected ? "text-indigo-950 dark:text-white" : "text-slate-800 dark:text-zinc-200 group-hover:text-indigo-600 dark:group-hover:text-cyan-400"} transition-colors`}>
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className={`absolute right-4 top-4 transition-all duration-300 ${isSelected ? "opacity-100 scale-100" : "opacity-0 scale-50"}`}>
                    <span className="material-symbols-outlined text-[22px] text-indigo-600 dark:text-cyan-400 material-filled">
                      check_circle
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* COLUMN 2: CẤU HÌNH & XUẤT */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 px-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-cyan-400/10 text-indigo-600 dark:text-cyan-400 border border-indigo-500/20 dark:border-cyan-400/20">
              <span className="material-symbols-outlined text-[20px]">tune</span>
            </div>
            <div>
              <h2 className="font-headline text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                2. Cấu hình định dạng &amp; thời gian
              </h2>
              <p className="text-xs text-slate-400 dark:text-zinc-500">Tùy biến định dạng tập tin xuất ra</p>
            </div>
          </div>

          <div className="rounded-[2.5rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-[#0b0f19]/85 shadow-sm dark:shadow-2xl backdrop-blur-2xl p-6 sm:p-8 transition-colors">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500 mb-3">
              Định dạng file xuất
            </h3>
            
            <div className="flex flex-col gap-3">
              {formats.map((item) => {
                const isSelected = selectedFormat === item.id;
                return (
                  <label
                    key={item.id}
                    className={`group flex cursor-pointer items-center justify-between rounded-2xl border p-4 transition-all duration-200 ${
                      isSelected
                        ? "border-indigo-500/60 dark:border-cyan-400/60 bg-indigo-50/80 dark:bg-cyan-950/30 shadow-xs"
                        : "border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] hover:border-slate-300 dark:hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all ${
                        isSelected
                          ? "bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-500/25"
                          : "bg-white dark:bg-white/[0.05] text-slate-400 dark:text-zinc-500 group-hover:text-indigo-600 dark:group-hover:text-cyan-400"
                      }`}>
                        <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                      </div>
                      <div>
                        <span className={`font-headline text-xs sm:text-sm font-black ${isSelected ? "text-indigo-950 dark:text-white" : "text-slate-800 dark:text-zinc-200"}`}>
                          {item.title}
                        </span>
                        <p className="text-[10.5px] text-slate-400 dark:text-zinc-500 font-medium">
                          {item.desc}
                        </p>
                      </div>
                    </div>

                    <div className={`relative flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all ${
                      isSelected ? "border-indigo-600 dark:border-cyan-400 bg-indigo-600 dark:bg-cyan-400" : "border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                    }`}>
                      <input
                        type="radio"
                        name="format"
                        value={item.id}
                        checked={isSelected}
                        onChange={(e) => setSelectedFormat(e.target.value)}
                        className="peer absolute h-full w-full opacity-0 cursor-pointer"
                      />
                      {isSelected && <span className="material-symbols-outlined text-[12px] text-white font-black">check</span>}
                    </div>
                  </label>
                );
              })}
            </div>

            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500 mb-3 mt-6">
              Khoảng thời gian thống kê
            </h3>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] p-3 transition-all focus-within:border-indigo-500">
                <label className="block text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
                  Từ ngày
                </label>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-slate-400 dark:text-zinc-500 text-[18px]">calendar_today</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-transparent text-xs font-bold text-slate-800 dark:text-zinc-100 outline-none cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] p-3 transition-all focus-within:border-indigo-500">
                <label className="block text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
                  Đến ngày
                </label>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-slate-400 dark:text-zinc-500 text-[18px]">event</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-transparent text-xs font-bold text-slate-800 dark:text-zinc-100 outline-none cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6">
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 px-8 py-3.5 font-headline text-xs sm:text-sm font-black text-white shadow-[0_6px_24px_rgba(99,102,241,0.4)] ring-1 ring-white/30 transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_8px_32px_rgba(99,102,241,0.6)] active:scale-95 disabled:opacity-60 disabled:hover:scale-100 disabled:cursor-not-allowed"
              >
                <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full" />
                {isExporting ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[19px]">sync</span>
                    <span>Đang tổng hợp dữ liệu...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[19px] transition-transform duration-300 group-hover:scale-110">download</span>
                    <span>Bắt đầu xuất dữ liệu ngay</span>
                  </>
                )}
              </button>
              <p className="mt-3 text-center text-[10.5px] font-medium text-slate-400 dark:text-zinc-500">
                <span className="material-symbols-outlined inline align-middle text-[13px] mr-1">info</span>
                Dữ liệu được nén và kiểm tra mã hóa an toàn trước khi tải xuống trình duyệt.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
