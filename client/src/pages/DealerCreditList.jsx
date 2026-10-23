import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL =
    `${import.meta.env.VITE_API_URL}/api/dealer-credit`;
const PAGE_SIZE = 50;

const currency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN")}`;

const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "-";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

function DealerCreditList() {
    const navigate = useNavigate();

    // ========================================
    // DATA
    // ========================================

    const [credits, setCredits] = useState([]);
    const [branches, setBranches] = useState([]);

    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    // ========================================
    // PAGINATION
    // ========================================

    const [currentPage, setCurrentPage] =
        useState(1);

    const [totalPages, setTotalPages] =
        useState(1);

    const [totalRecords, setTotalRecords] =
        useState(0);

    // ========================================
    // BRANCH FILTER
    // ========================================

    const [selectedBranch, setSelectedBranch] =
        useState("");

    // ========================================
    // SUMMARY
    // ========================================

    const [summary, setSummary] = useState({
        totalCredits: 0,
        totalCredit: 0,
        totalPaid: 0,
        totalOutstanding: 0,
    });

    // ========================================
    // PAYMENT MODAL
    // ========================================

    const [selectedCredit, setSelectedCredit] =
        useState(null);

    const [paymentAmount, setPaymentAmount] =
        useState("");

    const [paymentDate, setPaymentDate] =
        useState(
            new Date()
                .toISOString()
                .slice(0, 10)
        );

    const [paymentNotes, setPaymentNotes] =
        useState("");

    const [paymentLoading, setPaymentLoading] =
        useState(false);

    // ========================================
    // HISTORY
    // ========================================

    const [historyCredit, setHistoryCredit] =
        useState(null);

    const [editingPayment, setEditingPayment] =
        useState(null);

    const [deletingPayment, setDeletingPayment] =
        useState(null);

    // ========================================
    // ROLE
    // ========================================

    const getCurrentUser = () => {
        const possibleKeys = [
            "user",
            "currentUser",
            "authUser",
        ];

        for (const key of possibleKeys) {
            const value =
                localStorage.getItem(key);

            if (!value) continue;

            try {
                const parsed =
                    JSON.parse(value);

                if (parsed?.role) {
                    return parsed;
                }

                if (parsed?.user?.role) {
                    return parsed.user;
                }
            } catch {
                // Ignore invalid JSON
            }
        }

        return null;
    };

    const currentUser =
        getCurrentUser();

    const userRole = String(
        currentUser?.role || ""
    ).toLowerCase();

    const isOwner =
        userRole === "owner";

    // ========================================
    // FETCH CREDITS
    // ========================================

    const fetchCredits = async (
        page = currentPage,
        branch = selectedBranch
    ) => {
        try {
            setLoading(true);
            setMessage("");

            const token =
                localStorage.getItem("token");

            if (!token) {
                throw new Error(
                    "Login session not found. Please login again."
                );
            }

            const params =
                new URLSearchParams();

            params.set(
                "page",
                String(page)
            );

            params.set(
                "limit",
                String(PAGE_SIZE)
            );

            if (branch) {
                params.set(
                    "branch",
                    branch
                );
            }

            const response =
                await fetch(
                    `${API_URL}?${params.toString()}`,
                    {
                        headers: {
                            Authorization:
                                `Bearer ${token}`,
                        },
                    }
                );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ||
                        "Failed to load dealer credits"
                );
            }

            setCredits(
                data.dealerCredits || []
            );

            setBranches(
                data.branches || []
            );

            setSummary(
                data.summary || {
                    totalCredits: 0,
                    totalCredit: 0,
                    totalPaid: 0,
                    totalOutstanding: 0,
                }
            );

            setTotalRecords(
                data.pagination?.total || 0
            );

            setTotalPages(
                Math.max(
                    1,
                    data.pagination
                        ?.totalPages || 1
                )
            );

            setCurrentPage(
                data.pagination?.page ||
                    page
            );

        } catch (error) {
            console.error(error);

            setMessage(
                error.message ||
                    "Unable to load dealer credits."
            );
        } finally {
            setLoading(false);
        }
    };

    // ========================================
    // INITIAL LOAD
    // ========================================

    useEffect(() => {
        // Initial data load. This fetch updates React state after the API response.
     
        fetchCredits(1, "");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ========================================
    // BRANCH CHANGE
    // ========================================

    const handleBranchChange = (e) => {
        const branch =
            e.target.value;

        setSelectedBranch(branch);

        setCurrentPage(1);

        fetchCredits(
            1,
            branch
        );
    };

    // ========================================
    // PAGE CHANGE
    // ========================================

    const goToPage = (page) => {
        if (
            page < 1 ||
            page > totalPages ||
            loading
        ) {
            return;
        }

        setCurrentPage(page);

        fetchCredits(
            page,
            selectedBranch
        );
    };

    // ========================================
    // PAYMENT MODAL
    // ========================================

    const openPayment = (credit) => {
        setSelectedCredit(credit);

        setPaymentAmount("");

        setPaymentDate(
            new Date()
                .toISOString()
                .slice(0, 10)
        );

        setPaymentNotes("");
    };

    const closePayment = () => {
        if (paymentLoading) return;

        setSelectedCredit(null);
        setPaymentAmount("");
        setPaymentNotes("");
    };

    // ========================================
    // RECORD PAYMENT
    // ========================================

    const handlePayment = async (e) => {
        e.preventDefault();

        if (!selectedCredit) return;

        const amount =
            Number(paymentAmount);

        if (!amount || amount <= 0) {
            alert(
                "Enter a valid payment amount."
            );
            return;
        }

        if (
            amount >
            Number(
                selectedCredit.outstandingAmount
            )
        ) {
            alert(
                `Payment cannot exceed ${currency(
                    selectedCredit.outstandingAmount
                )}`
            );

            return;
        }

        try {
            setPaymentLoading(true);

            const token =
                localStorage.getItem("token");

            const response =
                await fetch(
                    `${API_URL}/${selectedCredit._id}/payment`,
                    {
                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json",

                            Authorization:
                                `Bearer ${token}`,
                        },

                        body: JSON.stringify({
                            paymentAmount:
                                amount,

                            paymentDate,

                            notes:
                                paymentNotes.trim(),
                        }),
                    }
                );

            const data =
                await response.json();

            if (!response.ok) {
                alert(
                    data.message ||
                        "Payment could not be recorded."
                );

                return;
            }

            alert(
                "Payment recorded successfully."
            );

            setSelectedCredit(null);

            setPaymentAmount("");
            setPaymentNotes("");

            await fetchCredits(
                currentPage,
                selectedBranch
            );

        } catch (error) {
            console.error(error);

            alert(
                "Server connection failed."
            );
        } finally {
            setPaymentLoading(false);
        }
    };

    // ========================================
    // HISTORY
    // ========================================

    const openHistory = (credit) => {
        setHistoryCredit(credit);
    };

    const closeHistory = () => {
        if (
            paymentLoading ||
            editingPayment ||
            deletingPayment
        ) {
            return;
        }

        setHistoryCredit(null);
    };

    // ========================================
    // EDIT PAYMENT
    // ========================================

    const startEditPayment = (payment) => {
        setEditingPayment({
            ...payment,

            originalAmount:
                payment.amount,

            paymentDate:
                payment.paymentDate
                    ? new Date(
                        payment.paymentDate
                    )
                        .toISOString()
                        .slice(0, 10)
                    : new Date()
                        .toISOString()
                        .slice(0, 10),

            amount:
                payment.amount || "",
        });
    };

    const cancelEditPayment = () => {
        if (paymentLoading) return;

        setEditingPayment(null);
    };

    const handleEditPayment = async (e) => {
        e.preventDefault();

        if (
            !historyCredit ||
            !editingPayment
        ) {
            return;
        }

        const amount =
            Number(
                editingPayment.amount
            );

        if (!amount || amount <= 0) {
            alert(
                "Enter a valid payment amount."
            );

            return;
        }

        const oldAmount =
            Number(
                editingPayment.originalAmount ||
                    editingPayment.amount ||
                    0
            );

        const allowedMaximum =
            Number(
                historyCredit.outstandingAmount ||
                    0
            ) + oldAmount;

        if (
            amount >
            allowedMaximum
        ) {
            alert(
                `Payment cannot exceed ${currency(
                    allowedMaximum
                )}`
            );

            return;
        }

        try {
            setPaymentLoading(true);

            const token =
                localStorage.getItem("token");

            const response =
                await fetch(
                    `${API_URL}/${historyCredit._id}/payment/${editingPayment._id}`,
                    {
                        method: "PUT",

                        headers: {
                            "Content-Type":
                                "application/json",

                            Authorization:
                                `Bearer ${token}`,
                        },

                        body: JSON.stringify({
                            paymentAmount:
                                amount,

                            paymentDate:
                                editingPayment.paymentDate,

                            notes:
                                (
                                    editingPayment.notes ||
                                    ""
                                ).trim(),
                        }),
                    }
                );

            const data =
                await response.json();

            if (!response.ok) {
                alert(
                    data.message ||
                        "Payment could not be updated."
                );

                return;
            }

            alert(
                "Payment updated successfully."
            );

            setEditingPayment(null);

            setHistoryCredit(
                data.dealerCredit
            );

            await fetchCredits(
                currentPage,
                selectedBranch
            );

        } catch (error) {
            console.error(error);

            alert(
                "Server connection failed."
            );
        } finally {
            setPaymentLoading(false);
        }
    };

    // ========================================
    // DELETE PAYMENT
    // ========================================

    const askDeletePayment = (payment) => {
        if (!isOwner) {
            alert(
                "Only the owner can delete payments."
            );

            return;
        }

        setDeletingPayment(payment);
    };

    const cancelDeletePayment = () => {
        if (paymentLoading) return;

        setDeletingPayment(null);
    };

    const confirmDeletePayment = async () => {
        if (
            !historyCredit ||
            !deletingPayment
        ) {
            return;
        }

        if (!isOwner) {
            alert(
                "Only the owner can delete payments."
            );

            return;
        }

        try {
            setPaymentLoading(true);

            const token =
                localStorage.getItem("token");

            const response =
                await fetch(
                    `${API_URL}/${historyCredit._id}/payment/${deletingPayment._id}`,
                    {
                        method: "DELETE",

                        headers: {
                            Authorization:
                                `Bearer ${token}`,
                        },
                    }
                );

            const data =
                await response.json();

            if (!response.ok) {
                alert(
                    data.message ||
                        "Payment could not be deleted."
                );

                return;
            }

            alert(
                "Payment deleted successfully."
            );

            setDeletingPayment(null);

            setHistoryCredit(
                data.dealerCredit
            );

            await fetchCredits(
                currentPage,
                selectedBranch
            );

        } catch (error) {
            console.error(error);

            alert(
                "Server connection failed."
            );
        } finally {
            setPaymentLoading(false);
        }
    };

    // ========================================
    // STATUS STYLE
    // ========================================

    const getStatusStyle = (status) => {
        if (status === "Paid") {
            return {
                background: "#dcfce7",
                color: "#15803d",
            };
        }

        if (
            status === "Partially Paid"
        ) {
            return {
                background: "#dbeafe",
                color: "#2563eb",
            };
        }

        if (status === "Overdue") {
            return {
                background: "#fee2e2",
                color: "#dc2626",
            };
        }

        return {
            background: "#fef3c7",
            color: "#b45309",
        };
    };

    // ========================================
    // PAGE NUMBER BUTTONS
    // ========================================

    const getPageNumbers = () => {
        const pages = [];

        if (totalPages <= 7) {
            for (
                let i = 1;
                i <= totalPages;
                i++
            ) {
                pages.push(i);
            }

            return pages;
        }

        pages.push(1);

        if (currentPage > 4) {
            pages.push("...");
        }

        const start =
            Math.max(
                2,
                currentPage - 1
            );

        const end =
            Math.min(
                totalPages - 1,
                currentPage + 1
            );

        for (
            let i = start;
            i <= end;
            i++
        ) {
            pages.push(i);
        }

        if (
            currentPage <
            totalPages - 3
        ) {
            pages.push("...");
        }

        pages.push(totalPages);

        return pages;
    };

    // ========================================
    // PAGE
    // ========================================

    return (
        <>
            <style>{`

                * {
                    box-sizing: border-box;
                }

                .dealer-page {
                    min-height: 100vh;
                    padding: 40px;
                    background: #f4f7fa;
                    color: #102a43;
                    font-family: Arial, sans-serif;
                }

                .dealer-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    gap: 20px;
                    margin-bottom: 30px;
                }

                .dealer-label {
                    color: #0f9d8c;
                    font-size: 12px;
                    font-weight: 800;
                    letter-spacing: 1.5px;
                }

                .dealer-header h1 {
                    margin: 8px 0;
                    font-size: 34px;
                    color: #102a43;
                }

                .dealer-header p {
                    margin: 0;
                    color: #64748b;
                    font-size: 15px;
                }

                .add-button {
                    border: none;
                    padding: 13px 20px;
                    border-radius: 11px;
                    background: #0f9d8c;
                    color: white;
                    font-size: 14px;
                    font-weight: 700;
                    cursor: pointer;
                    box-shadow: 0 5px 15px rgba(15,157,140,.2);
                }

                .add-button:hover {
                    background: #087f72;
                }

                .summary-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 20px;
                    margin-bottom: 25px;
                }

                .summary-card {
                    padding: 24px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 18px;
                    box-shadow: 0 8px 25px rgba(15,23,42,.05);
                }

                .summary-card span {
                    display: block;
                    color: #64748b;
                    font-size: 13px;
                    margin-bottom: 10px;
                }

                .summary-card strong {
                    font-size: 27px;
                    color: #102a43;
                }

                .summary-card.paid strong {
                    color: #0f9d8c;
                }

                .summary-card.outstanding strong {
                    color: #d97706;
                }

                .table-card {
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 8px 25px rgba(15,23,42,.05);
                }

                .table-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 25px 28px;
                    border-bottom: 1px solid #edf2f7;
                    gap: 15px;
                }

                .table-header h2 {
                    margin: 0 0 5px;
                    font-size: 20px;
                    color: #102a43;
                }

                .table-header p {
                    margin: 0;
                    color: #64748b;
                    font-size: 13px;
                }

                .refresh-button {
                    border: 1px solid #d6e0e7;
                    padding: 9px 15px;
                    border-radius: 9px;
                    background: white;
                    color: #334e68;
                    font-weight: 600;
                    cursor: pointer;
                }

                .refresh-button:hover {
                    background: #f1f5f9;
                }

                .table-wrapper {
                    width: 100%;
                    overflow-x: auto;
                }

                .dealer-table {
                    width: 100%;
                    min-width: 1100px;
                    border-collapse: collapse;
                }

                .dealer-table th {
                    padding: 15px 18px;
                    background: #f8fafc;
                    color: #64748b;
                    text-align: left;
                    font-size: 11px;
                    font-weight: 800;
                    text-transform: uppercase;
                    letter-spacing: .5px;
                }

                .dealer-table td {
                    padding: 18px;
                    border-top: 1px solid #edf2f7;
                    color: #52606d;
                    font-size: 13px;
                }

                .dealer-table td strong {
                    color: #102a43;
                }

                .outstanding {
                    color: #d97706 !important;
                    font-weight: 800;
                }

                .status {
                    display: inline-block;
                    padding: 7px 11px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 800;
                    white-space: nowrap;
                }

                .action-buttons {
                    display: flex;
                    gap: 7px;
                    flex-wrap: wrap;
                }

                .payment-button,
                .history-button {
                    border: none;
                    padding: 9px 13px;
                    border-radius: 9px;
                    color: white;
                    font-size: 12px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .payment-button {
                    background: #102a43;
                }

                .payment-button:hover {
                    background: #0f766e;
                }

                .history-button {
                    background: #64748b;
                }

                .history-button:hover {
                    background: #475569;
                }

                .paid-text {
                    padding: 7px 11px;
                    border-radius: 20px;
                    background: #dcfce7;
                    color: #15803d;
                    font-size: 11px;
                    font-weight: 800;
                }

                .empty-state,
                .loading-state {
                    padding: 70px 20px;
                    text-align: center;
                    color: #64748b;
                }

                .empty-state h3 {
                    color: #102a43;
                    margin: 10px 0;
                }

                .message {
                    margin-bottom: 20px;
                    padding: 14px 18px;
                    border-radius: 10px;
                    background: #fee2e2;
                    color: #b91c1c;
                    font-weight: 600;
                }

                /* PAGINATION */

                .pagination {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 15px;
                    padding: 18px 25px;
                    border-top: 1px solid #edf2f7;
                    flex-wrap: wrap;
                }

                .pagination-info {
                    color: #64748b;
                    font-size: 13px;
                }

                .pagination-buttons {
                    display: flex;
                    align-items: center;
                    gap: 5px;
                }

                .page-button {
                    min-width: 36px;
                    height: 36px;
                    padding: 0 10px;
                    border: 1px solid #d6e0e7;
                    border-radius: 8px;
                    background: white;
                    color: #334e68;
                    font-weight: 600;
                    cursor: pointer;
                }

                .page-button:hover:not(:disabled) {
                    background: #f1f5f9;
                }

                .page-button.active {
                    border-color: #0f9d8c;
                    background: #0f9d8c;
                    color: white;
                }

                .page-button:disabled {
                    opacity: .45;
                    cursor: not-allowed;
                }

                .page-dots {
                    padding: 0 5px;
                    color: #64748b;
                }

                /* MODALS */

                .modal-overlay {
                    position: fixed;
                    inset: 0;
                    z-index: 9999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 20px;
                    background: rgba(15,23,42,.58);
                    backdrop-filter: blur(5px);
                }

                .modal {
                    width: 100%;
                    max-width: 520px;
                    max-height: 90vh;
                    overflow-y: auto;
                    background: white;
                    border-radius: 20px;
                    box-shadow: 0 30px 80px rgba(0,0,0,.25);
                }

                .history-modal {
                    max-width: 700px;
                }

                .confirm-modal {
                    max-width: 440px;
                }

                .modal-top {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    padding: 25px 28px;
                    border-bottom: 1px solid #edf2f7;
                }

                .modal-top span {
                    color: #0f9d8c;
                    font-size: 11px;
                    font-weight: 800;
                    letter-spacing: 1px;
                }

                .modal-top h2 {
                    margin: 6px 0 0;
                    font-size: 22px;
                    color: #102a43;
                }

                .close-button {
                    width: 34px;
                    height: 34px;
                    border: none;
                    border-radius: 50%;
                    background: #f1f5f9;
                    color: #475569;
                    font-size: 22px;
                    cursor: pointer;
                }

                .dealer-info {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 15px;
                    margin: 22px 28px;
                    padding: 18px;
                    border-radius: 13px;
                    background: #f8fafc;
                }

                .dealer-info span {
                    display: block;
                    margin-bottom: 5px;
                    color: #64748b;
                    font-size: 11px;
                }

                .dealer-info strong {
                    color: #102a43;
                    font-size: 15px;
                }

                .modal-form {
                    padding: 0 28px 28px;
                }

                .field {
                    margin-bottom: 18px;
                }

                .field label {
                    display: block;
                    margin-bottom: 7px;
                    color: #334e68;
                    font-size: 13px;
                    font-weight: 700;
                }

                .field input,
                .field textarea {
                    width: 100%;
                    padding: 13px;
                    border: 1px solid #d6e0e7;
                    border-radius: 10px;
                    background: #f9fbfc;
                    color: #102a43;
                    font-size: 14px;
                    outline: none;
                }

                .field input:focus,
                .field textarea:focus {
                    border-color: #0f9d8c;
                    background: white;
                    box-shadow: 0 0 0 3px rgba(15,157,140,.1);
                }

                .modal-actions {
                    display: flex;
                    justify-content: flex-end;
                    gap: 10px;
                    margin-top: 25px;
                }

                .cancel-button,
                .save-button,
                .delete-button {
                    padding: 12px 20px;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .cancel-button {
                    border: 1px solid #d6e0e7;
                    background: white;
                    color: #475569;
                }

                .save-button {
                    border: none;
                    background: #0f9d8c;
                    color: white;
                }

                .delete-button {
                    border: none;
                    background: #dc2626;
                    color: white;
                }

                .history-summary {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 12px;
                    margin: 22px 28px;
                }

                .history-summary-card {
                    padding: 14px;
                    border-radius: 12px;
                    background: #f8fafc;
                }

                .history-summary-card span {
                    display: block;
                    margin-bottom: 5px;
                    color: #64748b;
                    font-size: 11px;
                }

                .history-summary-card strong {
                    color: #102a43;
                    font-size: 17px;
                }

                .history-summary-card.paid strong {
                    color: #0f9d8c;
                }

                .history-summary-card.outstanding strong {
                    color: #d97706;
                }

                .payment-history {
                    padding: 0 28px 28px;
                }

                .payment-history-title {
                    margin: 0 0 12px;
                    color: #102a43;
                    font-size: 14px;
                }

                .payment-history-row {
                    display: flex;
                    align-items: center;
                    gap: 15px;
                    padding: 14px;
                    margin-bottom: 9px;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    background: white;
                }

                .payment-history-number {
                    width: 36px;
                    height: 36px;
                    flex-shrink: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    background: #e7f7f4;
                    color: #087f72;
                    font-weight: 800;
                    font-size: 12px;
                }

                .payment-history-main {
                    flex: 1;
                    min-width: 0;
                }

                .payment-history-main strong {
                    display: block;
                    color: #102a43;
                    font-size: 14px;
                }

                .payment-history-main span {
                    display: block;
                    margin-top: 4px;
                    color: #64748b;
                    font-size: 11px;
                }

                .payment-history-actions {
                    display: flex;
                    gap: 7px;
                }

                .edit-payment-button,
                .delete-payment-button {
                    border: none;
                    padding: 8px 11px;
                    border-radius: 8px;
                    color: white;
                    font-size: 11px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .edit-payment-button {
                    background: #2563eb;
                }

                .delete-payment-button {
                    background: #dc2626;
                }

                .no-payments {
                    padding: 30px 15px;
                    border-radius: 12px;
                    background: #f8fafc;
                    color: #64748b;
                    text-align: center;
                    font-size: 13px;
                }

                .legacy-payment-note {
                    margin-top: 12px;
                    padding: 11px 13px;
                    border-radius: 10px;
                    background: #fff7e6;
                    color: #92400e;
                    font-size: 11px;
                }

                .confirm-text {
                    padding: 0 28px;
                    color: #52606d;
                    font-size: 13px;
                    line-height: 1.6;
                }

                @media (max-width: 850px) {
                    .dealer-page {
                        padding: 25px 18px;
                    }

                    .dealer-header {
                        flex-direction: column;
                    }

                    .add-button {
                        width: 100%;
                    }

                    .summary-grid {
                        grid-template-columns: 1fr 1fr;
                    }

                    .history-summary {
                        grid-template-columns: 1fr;
                    }

                    .table-header {
                        flex-direction: column;
                        align-items: flex-start;
                    }
                }

                @media (max-width: 600px) {
                    .summary-grid {
                        grid-template-columns: 1fr;
                    }

                    .dealer-info {
                        grid-template-columns: 1fr;
                        margin: 18px 20px;
                    }

                    .modal-top {
                        padding: 20px;
                    }

                    .modal-form {
                        padding: 0 20px 20px;
                    }

                    .history-summary {
                        margin: 18px 20px;
                    }

                    .payment-history {
                        padding: 0 20px 20px;
                    }

                    .payment-history-row {
                        align-items: flex-start;
                        flex-wrap: wrap;
                    }

                    .payment-history-actions {
                        width: 100%;
                        margin-left: 51px;
                    }

                    .edit-payment-button,
                    .delete-payment-button {
                        flex: 1;
                    }

                    .modal-actions {
                        flex-direction: column-reverse;
                    }

                    .cancel-button,
                    .save-button,
                    .delete-button {
                        width: 100%;
                    }

                    .pagination {
                        justify-content: center;
                    }
                }

            `}</style>

            <main className="dealer-page">

                {/* HEADER */}

                <div className="dealer-header">

                    <div>

                        <span className="dealer-label">
                            BUSINESS PAYABLE
                        </span>

                        <h1>
                            Dealer Credits
                        </h1>

                        <p>
                            View credit received from
                            dealers and track outstanding
                            payments.
                        </p>

                    </div>

                    <button
                        className="add-button"
                        onClick={() =>
                            navigate(
                                "/dealer-credit"
                            )
                        }
                    >
                        + Add Dealer Credit
                    </button>

                </div>

                {/* SUMMARY */}

                <div className="summary-grid">

                    <div className="summary-card">

                        <span>
                            Total Credits
                        </span>

                        <strong>
                            {Number(
                                summary.totalCredits ||
                                    0
                            ).toLocaleString(
                                "en-IN"
                            )}
                        </strong>

                    </div>

                    <div className="summary-card">

                        <span>
                            Total Credit
                        </span>

                        <strong>
                            {currency(
                                summary.totalCredit
                            )}
                        </strong>

                    </div>

                    <div className="summary-card paid">

                        <span>
                            Total Paid
                        </span>

                        <strong>
                            {currency(
                                summary.totalPaid
                            )}
                        </strong>

                    </div>

                    <div className="summary-card outstanding">

                        <span>
                            Outstanding
                        </span>

                        <strong>
                            {currency(
                                summary.totalOutstanding
                            )}
                        </strong>

                    </div>

                </div>

                {message && (
                    <div className="message">
                        {message}
                    </div>
                )}

                {/* TABLE */}

                <section className="table-card">

                    <div className="table-header">

                        <div>

                            <h2>
                                Dealer Credit Records
                            </h2>

                            <p>
                                Showing only 50 records
                                at a time for faster
                                performance.
                            </p>

                        </div>

                        <div
                            style={{
                                display: "flex",
                                alignItems:
                                    "center",
                                gap: "10px",
                                flexWrap:
                                    "wrap",
                                justifyContent:
                                    "flex-end",
                            }}
                        >

                            {isOwner && (
                                <select
                                    value={
                                        selectedBranch
                                    }
                                    onChange={
                                        handleBranchChange
                                    }
                                    style={{
                                        padding:
                                            "10px 13px",
                                        border:
                                            "1px solid #d6e0e7",
                                        borderRadius:
                                            "9px",
                                        background:
                                            "white",
                                        color:
                                            "#334e68",
                                        fontWeight:
                                            600,
                                        cursor:
                                            "pointer",
                                        outline:
                                            "none",
                                    }}
                                >

                                    <option value="">
                                        All Branches
                                    </option>

                                    {branches.map(
                                        (branch) => (
                                            <option
                                                key={
                                                    branch
                                                }
                                                value={
                                                    branch
                                                }
                                            >
                                                {branch}
                                            </option>
                                        )
                                    )}

                                </select>
                            )}

                            <button
                                className="refresh-button"
                                onClick={() =>
                                    fetchCredits(
                                        currentPage,
                                        selectedBranch
                                    )
                                }
                                disabled={
                                    loading
                                }
                            >
                                ↻ Refresh
                            </button>

                        </div>

                    </div>

                    {loading ? (

                        <div className="loading-state">
                            Loading dealer credits...
                        </div>

                    ) : credits.length === 0 ? (

                        <div className="empty-state">

                            <h3>
                                No Dealer Credits
                            </h3>

                            <p>
                                {selectedBranch
                                    ? `No dealer credits found for ${selectedBranch}.`
                                    : "Add a dealer credit to see it here."}
                            </p>

                        </div>

                    ) : (

                        <>

                            <div className="table-wrapper">

                                <table className="dealer-table">

                                    <thead>

                                        <tr>
                                            <th>
                                                Dealer
                                            </th>

                                            <th>
                                                Branch
                                            </th>

                                            <th>
                                                Credit Date
                                            </th>

                                            <th>
                                                Credit
                                            </th>

                                            <th>
                                                Paid
                                            </th>

                                            <th>
                                                Outstanding
                                            </th>

                                            <th>
                                                Due Date
                                            </th>

                                            <th>
                                                Status
                                            </th>

                                            <th>
                                                Action
                                            </th>
                                        </tr>

                                    </thead>

                                    <tbody>

                                        {credits.map(
                                            (credit) => (

                                                <tr
                                                    key={
                                                        credit._id
                                                    }
                                                >

                                                    <td>
                                                        <strong>
                                                            {
                                                                credit.dealerName
                                                            }
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {
                                                            credit.branch ||
                                                            "-"
                                                        }
                                                    </td>

                                                    <td>
                                                        {formatDate(
                                                            credit.creditDate
                                                        )}
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {currency(
                                                                credit.creditAmount
                                                            )}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {currency(
                                                            credit.paidAmount
                                                        )}
                                                    </td>

                                                    <td className="outstanding">
                                                        {currency(
                                                            credit.outstandingAmount
                                                        )}
                                                    </td>

                                                    <td>
                                                        {formatDate(
                                                            credit.dueDate
                                                        )}
                                                    </td>

                                                    <td>

                                                        <span
                                                            className="status"
                                                            style={getStatusStyle(
                                                                credit.status
                                                            )}
                                                        >
                                                            {
                                                                credit.status
                                                            }
                                                        </span>

                                                    </td>

                                                    <td>

                                                        <div className="action-buttons">

                                                            <button
                                                                className="history-button"
                                                                onClick={() =>
                                                                    openHistory(
                                                                        credit
                                                                    )
                                                                }
                                                            >
                                                                History
                                                            </button>

                                                            {Number(
                                                                credit.outstandingAmount
                                                            ) > 0 ? (

                                                                <button
                                                                    className="payment-button"
                                                                    onClick={() =>
                                                                        openPayment(
                                                                            credit
                                                                        )
                                                                    }
                                                                >
                                                                    Record Payment
                                                                </button>

                                                            ) : (

                                                                <span className="paid-text">
                                                                    ✓ Fully Paid
                                                                </span>

                                                            )}

                                                        </div>

                                                    </td>

                                                </tr>

                                            )
                                        )}

                                    </tbody>

                                </table>

                            </div>

                            {/* PAGINATION */}

                            <div className="pagination">

                                <div className="pagination-info">

                                    {totalRecords >
                                    0
                                        ? `Showing ${
                                              (currentPage -
                                                  1) *
                                                  PAGE_SIZE +
                                              1
                                          }–${Math.min(
                                              currentPage *
                                                  PAGE_SIZE,
                                              totalRecords
                                          )} of ${totalRecords.toLocaleString(
                                              "en-IN"
                                          )}`
                                        : "No records"}

                                </div>

                                <div className="pagination-buttons">

                                    <button
                                        className="page-button"
                                        disabled={
                                            currentPage ===
                                                1 ||
                                            loading
                                        }
                                        onClick={() =>
                                            goToPage(
                                                currentPage -
                                                    1
                                            )
                                        }
                                    >
                                        ‹
                                    </button>

                                    {getPageNumbers().map(
                                        (
                                            page,
                                            index
                                        ) =>
                                            page ===
                                            "..." ? (

                                                <span
                                                    className="page-dots"
                                                    key={
                                                        `dots-${index}`
                                                    }
                                                >
                                                    ...
                                                </span>

                                            ) : (

                                                <button
                                                    key={
                                                        page
                                                    }
                                                    className={`page-button ${
                                                        currentPage ===
                                                        page
                                                            ? "active"
                                                            : ""
                                                    }`}
                                                    disabled={
                                                        loading
                                                    }
                                                    onClick={() =>
                                                        goToPage(
                                                            page
                                                        )
                                                    }
                                                >
                                                    {
                                                        page
                                                    }
                                                </button>

                                            )
                                    )}

                                    <button
                                        className="page-button"
                                        disabled={
                                            currentPage >=
                                                totalPages ||
                                            loading
                                        }
                                        onClick={() =>
                                            goToPage(
                                                currentPage +
                                                    1
                                            )
                                        }
                                    >
                                        ›
                                    </button>

                                </div>

                            </div>

                        </>

                    )}

                </section>

                {/* ========================================
                    RECORD PAYMENT MODAL
                ======================================== */}

                {selectedCredit && (

                    <div
                        className="modal-overlay"
                        onClick={
                            closePayment
                        }
                    >

                        <div
                            className="modal"
                            onClick={(e) =>
                                e.stopPropagation()
                            }
                        >

                            <div className="modal-top">

                                <div>

                                    <span>
                                        DEALER PAYMENT
                                    </span>

                                    <h2>
                                        Record Payment
                                    </h2>

                                </div>

                                <button
                                    className="close-button"
                                    onClick={
                                        closePayment
                                    }
                                >
                                    ×
                                </button>

                            </div>

                            <div className="dealer-info">

                                <div>

                                    <span>
                                        Dealer
                                    </span>

                                    <strong>
                                        {
                                            selectedCredit.dealerName
                                        }
                                    </strong>

                                </div>

                                <div>

                                    <span>
                                        Outstanding
                                    </span>

                                    <strong>
                                        {currency(
                                            selectedCredit.outstandingAmount
                                        )}
                                    </strong>

                                </div>

                            </div>

                            <form
                                className="modal-form"
                                onSubmit={
                                    handlePayment
                                }
                            >

                                <div className="field">

                                    <label>
                                        Payment Amount
                                    </label>

                                    <input
                                        type="number"
                                        min="1"
                                        max={
                                            selectedCredit.outstandingAmount
                                        }
                                        step="0.01"
                                        placeholder="Enter payment amount"
                                        value={
                                            paymentAmount
                                        }
                                        onChange={(e) =>
                                            setPaymentAmount(
                                                e.target.value
                                            )
                                        }
                                        required
                                    />

                                </div>

                                <div className="field">

                                    <label>
                                        Payment Date
                                    </label>

                                    <input
                                        type="date"
                                        value={
                                            paymentDate
                                        }
                                        onChange={(e) =>
                                            setPaymentDate(
                                                e.target.value
                                            )
                                        }
                                        required
                                    />

                                </div>

                                <div className="field">

                                    <label>
                                        Notes
                                    </label>

                                    <textarea
                                        rows="3"
                                        placeholder="Example: Cash payment..."
                                        value={
                                            paymentNotes
                                        }
                                        onChange={(e) =>
                                            setPaymentNotes(
                                                e.target.value
                                            )
                                        }
                                    />

                                </div>

                                <div className="modal-actions">

                                    <button
                                        type="button"
                                        className="cancel-button"
                                        onClick={
                                            closePayment
                                        }
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="save-button"
                                        disabled={
                                            paymentLoading
                                        }
                                    >
                                        {paymentLoading
                                            ? "Saving..."
                                            : "Save Payment"}
                                    </button>

                                </div>

                            </form>

                        </div>

                    </div>

                )}

                {/* ========================================
                    PAYMENT HISTORY MODAL
                ======================================== */}

                {historyCredit &&
                    !editingPayment && (

                        <div
                            className="modal-overlay"
                            onClick={
                                closeHistory
                            }
                        >

                            <div
                                className="modal history-modal"
                                onClick={(e) =>
                                    e.stopPropagation()
                                }
                            >

                                <div className="modal-top">

                                    <div>

                                        <span>
                                            PAYMENT HISTORY
                                        </span>

                                        <h2>
                                            {
                                                historyCredit.dealerName
                                            }
                                        </h2>

                                    </div>

                                    <button
                                        className="close-button"
                                        onClick={
                                            closeHistory
                                        }
                                    >
                                        ×
                                    </button>

                                </div>

                                <div className="history-summary">

                                    <div className="history-summary-card">

                                        <span>
                                            Credit
                                        </span>

                                        <strong>
                                            {currency(
                                                historyCredit.creditAmount
                                            )}
                                        </strong>

                                    </div>

                                    <div className="history-summary-card paid">

                                        <span>
                                            Paid
                                        </span>

                                        <strong>
                                            {currency(
                                                historyCredit.paidAmount
                                            )}
                                        </strong>

                                    </div>

                                    <div className="history-summary-card outstanding">

                                        <span>
                                            Outstanding
                                        </span>

                                        <strong>
                                            {currency(
                                                historyCredit.outstandingAmount
                                            )}
                                        </strong>

                                    </div>

                                </div>

                                <div className="payment-history">

                                    <h3 className="payment-history-title">
                                        Recorded Payments
                                    </h3>

                                    {historyCredit.payments &&
                                    historyCredit.payments.length >
                                        0 ? (

                                        historyCredit.payments
                                            .slice()
                                            .reverse()
                                            .map(
                                                (
                                                    payment,
                                                    index
                                                ) => (

                                                    <div
                                                        className="payment-history-row"
                                                        key={
                                                            payment._id
                                                        }
                                                    >

                                                        <div className="payment-history-number">
                                                            {
                                                                index +
                                                                    1
                                                            }
                                                        </div>

                                                        <div className="payment-history-main">

                                                            <strong>
                                                                {currency(
                                                                    payment.amount
                                                                )}
                                                            </strong>

                                                            <span>
                                                                Date:{" "}
                                                                {formatDate(
                                                                    payment.paymentDate
                                                                )}

                                                                {payment.notes
                                                                    ? ` • ${payment.notes}`
                                                                    : ""}
                                                            </span>

                                                        </div>

                                                        <div className="payment-history-actions">

                                                            <button
                                                                className="edit-payment-button"
                                                                onClick={() =>
                                                                    startEditPayment(
                                                                        payment
                                                                    )
                                                                }
                                                            >
                                                                Edit
                                                            </button>

                                                            {isOwner && (

                                                                <button
                                                                    className="delete-payment-button"
                                                                    onClick={() =>
                                                                        askDeletePayment(
                                                                            payment
                                                                        )
                                                                    }
                                                                >
                                                                    Delete
                                                                </button>

                                                            )}

                                                        </div>

                                                    </div>

                                                )
                                            )

                                    ) : (

                                        <div className="no-payments">
                                            No individual payment
                                            records are available yet.
                                        </div>

                                    )}

                                    {Number(
                                        historyCredit.paidAmount
                                    ) > 0 &&
                                    (!historyCredit.payments ||
                                        historyCredit.payments.length ===
                                            0) && (

                                        <div className="legacy-payment-note">
                                            Existing paid amount was
                                            recorded before payment
                                            history was added.
                                        </div>

                                    )}

                                </div>

                            </div>

                        </div>

                    )}

                {/* ========================================
                    EDIT PAYMENT MODAL
                ======================================== */}

                {historyCredit &&
                    editingPayment && (

                        <div
                            className="modal-overlay"
                            onClick={
                                cancelEditPayment
                            }
                        >

                            <div
                                className="modal"
                                onClick={(e) =>
                                    e.stopPropagation()
                                }
                            >

                                <div className="modal-top">

                                    <div>

                                        <span>
                                            EDIT PAYMENT
                                        </span>

                                        <h2>
                                            Update Payment
                                        </h2>

                                    </div>

                                    <button
                                        className="close-button"
                                        onClick={
                                            cancelEditPayment
                                        }
                                    >
                                        ×
                                    </button>

                                </div>

                                <div className="dealer-info">

                                    <div>

                                        <span>
                                            Dealer
                                        </span>

                                        <strong>
                                            {
                                                historyCredit.dealerName
                                            }
                                        </strong>

                                    </div>

                                    <div>

                                        <span>
                                            Current Payment
                                        </span>

                                        <strong>
                                            {currency(
                                                editingPayment.originalAmount ||
                                                    editingPayment.amount
                                            )}
                                        </strong>

                                    </div>

                                </div>

                                <form
                                    className="modal-form"
                                    onSubmit={
                                        handleEditPayment
                                    }
                                >

                                    <div className="field">

                                        <label>
                                            Payment Amount
                                        </label>

                                        <input
                                            type="number"
                                            min="1"
                                            step="0.01"
                                            value={
                                                editingPayment.amount
                                            }
                                            onChange={(e) =>
                                                setEditingPayment(
                                                    {
                                                        ...editingPayment,
                                                        amount:
                                                            e.target.value,
                                                    }
                                                )
                                            }
                                            required
                                        />

                                    </div>

                                    <div className="field">

                                        <label>
                                            Payment Date
                                        </label>

                                        <input
                                            type="date"
                                            value={
                                                editingPayment.paymentDate
                                            }
                                            onChange={(e) =>
                                                setEditingPayment(
                                                    {
                                                        ...editingPayment,
                                                        paymentDate:
                                                            e.target.value,
                                                    }
                                                )
                                            }
                                            required
                                        />

                                    </div>

                                    <div className="field">

                                        <label>
                                            Notes
                                        </label>

                                        <textarea
                                            rows="3"
                                            value={
                                                editingPayment.notes ||
                                                ""
                                            }
                                            onChange={(e) =>
                                                setEditingPayment(
                                                    {
                                                        ...editingPayment,
                                                        notes:
                                                            e.target.value,
                                                    }
                                                )
                                            }
                                        />

                                    </div>

                                    <div className="modal-actions">

                                        <button
                                            type="button"
                                            className="cancel-button"
                                            onClick={
                                                cancelEditPayment
                                            }
                                            disabled={
                                                paymentLoading
                                            }
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="submit"
                                            className="save-button"
                                            disabled={
                                                paymentLoading
                                            }
                                        >
                                            {paymentLoading
                                                ? "Updating..."
                                                : "Update Payment"}
                                        </button>

                                    </div>

                                </form>

                            </div>

                        </div>

                    )}

                {/* ========================================
                    DELETE PAYMENT
                ======================================== */}

                {historyCredit &&
                    deletingPayment && (

                        <div
                            className="modal-overlay"
                            onClick={
                                cancelDeletePayment
                            }
                        >

                            <div
                                className="modal confirm-modal"
                                onClick={(e) =>
                                    e.stopPropagation()
                                }
                            >

                                <div className="modal-top">

                                    <div>

                                        <span>
                                            OWNER ACTION
                                        </span>

                                        <h2>
                                            Delete Payment?
                                        </h2>

                                    </div>

                                    <button
                                        className="close-button"
                                        onClick={
                                            cancelDeletePayment
                                        }
                                    >
                                        ×
                                    </button>

                                </div>

                                <p className="confirm-text">

                                    Are you sure you
                                    want to delete the
                                    payment of{" "}

                                    <strong>
                                        {currency(
                                            deletingPayment.amount
                                        )}
                                    </strong>

                                    ?

                                    The paid amount and
                                    outstanding amount
                                    will be recalculated.

                                </p>

                                <div
                                    className="modal-actions"
                                    style={{
                                        padding:
                                            "0 28px 28px",
                                    }}
                                >

                                    <button
                                        className="cancel-button"
                                        onClick={
                                            cancelDeletePayment
                                        }
                                        disabled={
                                            paymentLoading
                                        }
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        className="delete-button"
                                        onClick={
                                            confirmDeletePayment
                                        }
                                        disabled={
                                            paymentLoading
                                        }
                                    >
                                        {paymentLoading
                                            ? "Deleting..."
                                            : "Yes, Delete"}
                                    </button>

                                </div>

                            </div>

                        </div>

                    )}

            </main>
        </>
    );
}

export default DealerCreditList;