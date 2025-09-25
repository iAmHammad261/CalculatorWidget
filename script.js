const { jsPDF } = window.jspdf;
window.jsPDFAutoTable = window.jspdfAutoTable;

// --- UI Element Selectors ---
const projectNameSelect = document.getElementById('project-name');
const clientNameInput = document.getElementById('client-name');
const propertyTypeSelect = document.getElementById('property-type');
const calculationModeSelect = document.getElementById('calculation-mode');
const paymentConditionSelect = document.getElementById('payment-condition');
const installmentOptionsContainer = document.getElementById('installment-options-container');
const downpaymentPercentageInput = document.getElementById('downpayment-percentage');
const possessionContainer = document.getElementById('possession-container');
const possessionPercentageSelect = document.getElementById('possession-percentage');
const installmentDurationSelect = document.getElementById('installment-duration');
const plotSizeInputsDiv = document.getElementById('plot-size-inputs');
const plotSizeSelect = document.getElementById('plot-size');
const totalPriceInput = document.getElementById('total-price');
const priceValidationMsg = document.getElementById('price-validation-msg');
const customAreaInputsDiv = document.getElementById('custom-area-inputs');
const netAreaInput = document.getElementById('net-area');
const perSqFtPriceInput = document.getElementById('per-sq-ft-price');
const summaryTotalPrice = document.getElementById('summary-total-price');
const downpaymentCard = document.getElementById('downpayment-card');
const possessionCard = document.getElementById('possession-card');
const remainingCard = document.getElementById('remaining-card');
const installmentsNoCard = document.getElementById('installments-no-card');
const summaryInstallmentsNo = document.getElementById('summary-installments-no');
const installmentAmountCard = document.getElementById('installment-amount-card');
const downpaymentLabel = document.getElementById('downpayment-label');
const possessionLabel = document.getElementById('possession-label');
const summaryDownpayment = document.getElementById('summary-downpayment');
const summaryPossessionAmount = document.getElementById('summary-possession-amount');
const summaryRemaining = document.getElementById('summary-remaining');
const summaryInstallment = document.getElementById('summary-installment');
const installmentPlanContainer = document.getElementById('installment-plan-container');
const installmentTableBody = document.getElementById('installment-table-body');
const exportPdfButton = document.getElementById('export-pdf');
const whatsappButton = document.getElementById('send-whatsapp');
const whatsappNumberInput = document.getElementById('whatsapp-number');
const attachToLeadButton = document.getElementById('attach-to-lead');
const attachBtnText = document.getElementById('attach-btn-text');
const b24StatusMsg = document.getElementById('b24-status-msg');
const tabCalc = document.getElementById('tab-calc');
const tabSummary = document.getElementById('tab-summary');
const leftPanel = document.getElementById('left-panel');
const rightPanel = document.getElementById('right-panel');

// --- Configuration ---
const plotPriceRanges = {
    '1': { min: 30000000, max: 32500000 },
    '1.5': { min: 40000000, max: 42500000 }
};
let currentCalculations = {};
const logoUrl = 'https://i.postimg.cc/Y2mc6bX0/Logo-White.png';

/* ==============================
 * Helpers
 * ============================== */
const imageToBase64 = (url) => {
    return fetch(url)
        .then(response => response.blob())
        .then(blob => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        }));
};

function formatCurrency(amount) {
    const num = parseFloat(amount || 0);
    return `PKR ${num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function formatNumber(num) {
    const n = parseFloat(num || 0);
    return n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/* ==============================
 * Core Calculations
 * ============================== */
function calculate() {
    const mode = calculationModeSelect.value;
    const condition = paymentConditionSelect.value;
    const propertyType = propertyTypeSelect.value;
    let totalPrice = 0;

    if (mode === 'plot-size') {
        totalPrice = parseFloat(totalPriceInput.value) || 0;
        const selectedSize = plotSizeSelect.value;
        const priceRange = plotPriceRanges[selectedSize];
        if (totalPrice !== 0 && totalPrice < priceRange.min) {
            priceValidationMsg.textContent = `Min price is ${formatCurrency(priceRange.min)}`;
        } else if (totalPrice > priceRange.max) {
            priceValidationMsg.textContent = `Max price is ${formatCurrency(priceRange.max)}`;
        } else {
            priceValidationMsg.textContent = '';
        }
    } else {
        const netArea = parseFloat(netAreaInput.value) || 0;
        const perSqFtPrice = parseFloat(perSqFtPriceInput.value) || 0;
        totalPrice = netArea * perSqFtPrice;
        priceValidationMsg.textContent = '';
    }

    togglePaymentUi(condition);
    summaryTotalPrice.textContent = formatCurrency(totalPrice);

    currentCalculations = {
        mode,
        propertyType: propertyTypeSelect.value,
        projectName: projectNameSelect.options[projectNameSelect.selectedIndex].text,
        clientName: clientNameInput.value || 'Valued Client',
        plotSize: `${plotSizeSelect.options[plotSizeSelect.selectedIndex]?.text || ''}`,
        netArea: `${formatNumber(netAreaInput.value || 0)} sq. ft.`,
        perSqFtPrice: formatCurrency(perSqFtPriceInput.value || 0),
        totalPrice: formatCurrency(totalPrice),
        rawTotalPrice: totalPrice,
        condition: condition === 'installment' ? 'Installment Plan' : 'Full Payment',
    };

    if (condition === 'installment') {
        if (propertyType === 'Residential Plot') {
            possessionContainer.style.display = 'none';
            possessionCard.style.display = 'none';
        } else {
            possessionContainer.style.display = 'block';
            possessionCard.style.display = 'block';
        }

        let dpPercent = parseFloat(downpaymentPercentageInput.value) || 30;
        if (dpPercent < 30) dpPercent = 30;
        if (dpPercent > 100) dpPercent = 100;
        downpaymentPercentageInput.value = dpPercent;

        let possessionPercent = 0;
        if (propertyType !== 'Residential Plot') {
            possessionPercent = parseInt(possessionPercentageSelect.value);
        }

        const numberOfInstallments = parseInt(installmentDurationSelect.value);
        const downPayment = totalPrice * (dpPercent / 100);
        const possessionAmount = totalPrice * (possessionPercent / 100);
        const remainingAmount = totalPrice - downPayment - possessionAmount;
        const monthlyInstallment = numberOfInstallments > 0 ? remainingAmount / numberOfInstallments : 0;

        downpaymentLabel.textContent = `Downpayment (${dpPercent}%)`;
        possessionLabel.textContent = `On Possession (${possessionPercent}%)`;
        summaryDownpayment.textContent = formatCurrency(downPayment);
        summaryPossessionAmount.textContent = formatCurrency(possessionAmount);
        summaryRemaining.textContent = formatCurrency(remainingAmount);
        summaryInstallmentsNo.textContent = numberOfInstallments;
        summaryInstallment.textContent = formatCurrency(monthlyInstallment);

        Object.assign(currentCalculations, {
            downPaymentPercent: dpPercent,
            downPayment: formatCurrency(downPayment),
            possessionPercent,
            possessionAmount: formatCurrency(possessionAmount),
            remainingAmount: formatCurrency(remainingAmount),
            monthlyInstallment: formatCurrency(monthlyInstallment),
            numberOfInstallments,
        });
        generateInstallmentTable(monthlyInstallment, numberOfInstallments);
    } else {
        summaryDownpayment.textContent = formatCurrency(totalPrice);
    }
}

function toggleCalculationMode() {
    const mode = calculationModeSelect.value;
    if (mode === 'plot-size') {
        plotSizeInputsDiv.classList.remove('hidden');
        customAreaInputsDiv.classList.add('hidden');
        handlePlotSizeChange();
    } else {
        plotSizeInputsDiv.classList.add('hidden');
        customAreaInputsDiv.classList.remove('hidden');
        calculate();
    }
}

function togglePaymentUi(condition) {
    if (condition === 'installment') {
        installmentOptionsContainer.style.display = 'block';
        downpaymentCard.style.display = 'block';
        possessionCard.style.display = 'block';
        remainingCard.style.display = 'block';
        installmentsNoCard.style.display = 'block';
        installmentAmountCard.style.display = 'block';
        installmentPlanContainer.style.display = 'block';
        downpaymentLabel.textContent = 'Downpayment';
    } else {
        installmentOptionsContainer.style.display = 'none';
        downpaymentCard.style.display = 'block';
        possessionCard.style.display = 'none';
        remainingCard.style.display = 'none';
        installmentsNoCard.style.display = 'none';
        installmentAmountCard.style.display = 'none';
        installmentPlanContainer.style.display = 'none';
        downpaymentLabel.textContent = 'Full Payment';
    }
}

function validateAndClampPrice() {
    if (calculationModeSelect.value !== 'plot-size') return;
    const selectedSize = plotSizeSelect.value;
    const priceRange = plotPriceRanges[selectedSize];
    let totalPriceVal = parseFloat(totalPriceInput.value);
    if (isNaN(totalPriceVal) || totalPriceVal < priceRange.min) {
        totalPriceVal = priceRange.min;
    } else if (totalPriceVal > priceRange.max) {
        totalPriceVal = priceRange.max;
    }
    totalPriceInput.value = totalPriceVal;
    calculate();
}

function handlePlotSizeChange() {
    const selectedSize = plotSizeSelect.value;
    const priceRange = plotPriceRanges[selectedSize];
    totalPriceInput.value = priceRange.max;
    calculate();
}

function generateInstallmentTable(installmentAmount, months) {
    installmentTableBody.innerHTML = '';
    for (let i = 1; i <= months; i++) {
        const row = document.createElement('tr');
        row.className = i % 2 === 0 ? 'bg-slate-50' : 'bg-white';
        row.innerHTML = `
          <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800">${i}</td>
          <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-600">${formatCurrency(installmentAmount)}</td>`;
        installmentTableBody.appendChild(row);
    }
}

/* ==============================
 * PDF Generation
 * ============================== */
async function generateCustomPdfBlob(quoteNum) {
    const doc = new jsPDF();
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    let finalY = 0;

    const pciBlue = '#003366';
    const pciGold = '#D4AF37';
    const textDark = '#343A40';
    const textLight = '#6C757D';
    const bgLight = '#F8F9FA';

    // --- Header ---
    doc.setFillColor(bgLight);
    doc.rect(0, 0, pageW, 55, 'F');
    doc.setFillColor(pciBlue);
    doc.rect(0, 0, pageW, 40, 'F');

    try {
        const logoBase64 = await imageToBase64(logoUrl);
        doc.addImage(logoBase64, 'PNG', 15, 12, 50, 15);
    } catch (error) {
        console.error("Error loading logo, using text fallback:", error);
        doc.setFontSize(24);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor('#FFFFFF');
        doc.text('Premier Choice', 15, 22);
    }

    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#FFFFFF');
    doc.text('Investment Summary', pageW - 15, 28, { align: 'right' });

    // --- Client & Quote Info ---
    doc.autoTable({
        startY: 65,
        theme: 'plain',
        tableWidth: pageW - 30,
        margin: { left: 15 },
        body: [
            [{ content: 'PREPARED FOR', styles: { textColor: textLight, fontSize: 10 } },
            { content: 'SUMMARY #', styles: { halign: 'right', textColor: textLight, fontSize: 10 } }],
            [{ content: currentCalculations.clientName, styles: { textColor: textDark, fontStyle: 'bold', fontSize: 12 } },
            { content: quoteNum, styles: { halign: 'right', textColor: textDark, fontStyle: 'bold', fontSize: 11 } }],
            [{ content: `Project: ${currentCalculations.projectName}\nProperty Type: ${currentCalculations.propertyType}`, styles: { textColor: textLight, fontSize: 9 } },
            { content: `Date Issued: ${new Date().toLocaleDateString('en-GB')}`, styles: { halign: 'right', textColor: textLight, fontSize: 9 } }]
        ]
    });
    finalY = doc.autoTable.previous.finalY;

    // --- Main Description & Installment Table ---
    const tableBody = [];
    let description = `Investment for ${currentCalculations.projectName}\n`;
    if (currentCalculations.mode === 'custom-area') {
        description += `(${currentCalculations.netArea})`;
    } else {
        description += `(${currentCalculations.plotSize})`;
    }

    if (currentCalculations.condition === 'Installment Plan') {
        tableBody.push(['1', description, 'Total Price', currentCalculations.totalPrice]);
        for (let i = 1; i <= currentCalculations.numberOfInstallments; i++) {
            tableBody.push(['', `Installment #${i}`, '', currentCalculations.monthlyInstallment]);
        }
    } else {
        tableBody.push(['1', description, 'Full Payment', currentCalculations.totalPrice]);
    }

    doc.autoTable({
        startY: finalY + 15,
        head: [['#', 'DESCRIPTION', 'DETAILS', 'AMOUNT']],
        body: tableBody,
        theme: 'striped',
        headStyles: { fillColor: pciBlue, textColor: '#FFFFFF', fontStyle: 'bold' },
        columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 80 }, 3: { halign: 'right' } },
        didParseCell: (data) => {
            if (data.row.index === 0 && data.column.index === 1) {
                data.cell.styles.fontStyle = 'bold';
            }
            if (data.row.index > 0 && data.column.index === 1 && currentCalculations.condition === 'Installment Plan') {
                data.cell.styles.textColor = textLight;
                data.cell.styles.fontSize = 9;
            }
        }
    });
    finalY = doc.autoTable.previous.finalY;

    // --- Totals Summary Table ---
    let totalsBody = [];
    if (currentCalculations.condition === 'Installment Plan') {
        totalsBody = [
            ['Total Price:', currentCalculations.totalPrice],
            [`Down Payment (${currentCalculations.downPaymentPercent}%):`, currentCalculations.downPayment]
        ];
        if (currentCalculations.propertyType !== 'Residential Plot') {
            totalsBody.push([`On Possession (${currentCalculations.possessionPercent}%):`, currentCalculations.possessionAmount]);
        }
        totalsBody.push(['Remaining For Installments:', currentCalculations.remainingAmount]);
    } else {
        totalsBody = [['Grand Total:', currentCalculations.totalPrice]];
    }

    doc.autoTable({
        startY: finalY + 8,
        theme: 'plain',
        body: totalsBody,
        columnStyles: { 0: { fontStyle: 'bold', halign: 'right' }, 1: { halign: 'right', fontStyle: 'bold', textColor: textDark } },
        margin: { left: 100 }
    });

    // --- Footer ---
    const footerStartY = pageH - 25;
    doc.setDrawColor(pciGold);
    doc.setLineWidth(0.5);
    doc.line(15, footerStartY, pageW - 15, footerStartY);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(textLight);
    doc.text('This is a computer-generated document. Prices are subject to change. Please contact Premier Choice for confirmation.', pageW / 2, footerStartY + 7, { align: 'center' });
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(pciBlue);
    doc.text('Premier Choice International | Inspiring Lifestyle', pageW / 2, footerStartY + 13, { align: 'center' });

    return doc.output('blob');
}

/* ==============================
 * Bitrix24 Integration
 * ============================== */
const B24_LEAD_ENTITY_TYPE_ID = "1";

async function b24(method, params) {
    return new Promise((resolve, reject) => {
        BX24.callMethod(method, params, (res) => {
            if (res.error()) {
                const error = res.error();
                const errorMessage = error.ex?.error_description || error.toString();
                console.error(`❌ Bitrix24 API Error`, { method, paramsSummary: JSON.stringify(params).substring(0, 500), error: errorMessage, raw: error });
                const enhancedError = new Error(errorMessage);
                enhancedError.b24 = error;
                reject(enhancedError);
            } else {
                resolve(res.data());
            }
        });
    });
}

async function blobToBase64Raw(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const base64String = reader.result.split(',')[1];
            resolve(base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
    });
}

async function findOrCreateDriveFolder({ parentFolderId, folderName }) {
    console.log(`🔎 Searching for folder "${folderName}"...`);
    const children = await b24('disk.folder.getchildren', { id: parentFolderId });
    const existingFolder = children.find(item => item.TYPE === 'folder' && item.NAME === folderName);
    if (existingFolder) {
        console.log(`✅ Found existing folder. ID: ${existingFolder.ID}`);
        return existingFolder.ID;
    }
    console.log(`🤷 Folder not found. Creating...`);
    const newFolder = await b24('disk.folder.addsubfolder', { id: parentFolderId, data: { NAME: folderName } });
    const newFolderId = newFolder?.ID;
    if (!newFolderId) throw new Error("Could not get new folder ID.");
    console.log(`📁✔️ Created folder '${newFolder.NAME}' with ID: ${newFolderId}`);
    return newFolderId;
}

async function uploadToDriveFolder({ folderId, fileName, fileContent }) {
    const base64Content = await blobToBase64Raw(fileContent);
    const params = { id: folderId, data: { NAME: fileName }, fileContent: base64Content, generateUniqueName: true };
    const response = await b24('disk.folder.uploadfile', params);
    const driveFileId = response?.ID;
    if (!driveFileId) throw new Error("Drive upload failed.");
    console.log(`📥 Upload successful. File ID: ${driveFileId}`);
    return { driveFileId, name: response?.NAME };
}

async function appendFileToLeadUF_Disk({ leadId, ufCode, newFileName, newFileBlob }) {
    const { item } = await b24('crm.item.get', { entityTypeId: B24_LEAD_ENTITY_TYPE_ID, id: leadId, select: [ufCode] });
    const existingFiles = Array.isArray(item[ufCode]) ? item[ufCode].map(file => ({ id: file.id })) : [];
    const base64Content = await blobToBase64Raw(newFileBlob);
    const newFilePayload = [newFileName, base64Content];
    const finalPayload = [...existingFiles, newFilePayload];
    await b24('crm.item.update', { entityTypeId: B24_LEAD_ENTITY_TYPE_ID, id: leadId, fields: { [ufCode]: finalPayload } });
    console.log(`✅ File attached to lead field.`);
}

async function postLeadTimelineComment({ leadId, comment }) {
    const params = { fields: { ENTITY_TYPE_ID: B24_LEAD_ENTITY_TYPE_ID, ENTITY_ID: leadId, COMMENT: comment } };
    await b24('crm.timeline.comment.add', params);
    console.log(`🧾✔️ Timeline comment added.`);
}

async function generateAndAttachPdf() {
    console.log("⚡ Attach process triggered.");
    attachBtnText.textContent = 'Processing...';
    b24StatusMsg.classList.remove('text-green-600', 'text-red-600');
    attachToLeadButton.disabled = true;
    b24StatusMsg.textContent = 'Initializing...';

    try {
        const PARENT_DRIVE_FOLDER_ID = 99;
        const LEAD_FILE_UF_CODE = 'ufCrm_1758688640';

        b24StatusMsg.textContent = 'Getting lead context...';
        const placementInfo = BX24.placement.info();
        const leadId = Number(placementInfo?.options?.ID);
        if (!leadId) throw new Error('Could not get Lead ID.');

        b24StatusMsg.textContent = 'Fetching lead details...';
        const { item: leadData } = await b24('crm.item.get', { entityTypeId: B24_LEAD_ENTITY_TYPE_ID, id: leadId, select: ['id', 'title'] });
        if (!leadData) throw new Error('Failed to retrieve lead data.');

        const folderNameSource = (leadData.title || '').trim();
        const folderName = folderNameSource ? `${folderNameSource}-${leadId}` : `Lead-${leadId}`;

        b24StatusMsg.textContent = `Securing folder: ${folderName}...`;
        const leadFolderId = await findOrCreateDriveFolder({ parentFolderId: PARENT_DRIVE_FOLDER_ID, folderName: folderName });

        b24StatusMsg.textContent = 'Generating PDF...';
        validateAndClampPrice();
        const quoteNum = `PCI-202509-${Math.floor(Math.random() * 9000) + 1000}`;
        const pdfBlob = await generateCustomPdfBlob(quoteNum);

        const clientNameSafe = currentCalculations.clientName.replace(/[\s/\\?%*:|"<>]/g, '-');
        const projectNameSafe = currentCalculations.projectName.replace(/[\s/\\?%*:|"<>]/g, '-');
        const fileName = `Payment-Plan-${projectNameSafe}-${clientNameSafe}-${quoteNum}.pdf`;

        b24StatusMsg.textContent = 'Uploading PDF to Drive...';
        const { name: uploadedFileName } = await uploadToDriveFolder({ folderId: leadFolderId, fileName: fileName, fileContent: pdfBlob });

        b24StatusMsg.textContent = 'Attaching file to lead...';
        await appendFileToLeadUF_Disk({ leadId: leadId, ufCode: LEAD_FILE_UF_CODE, newFileName: fileName, newFileBlob: pdfBlob });

        b24StatusMsg.textContent = 'Adding timeline comment...';
        const comment = `[B]Payment Plan Processed[/B]\n- File "${uploadedFileName}" saved to Drive and attached to lead.`;
        await postLeadTimelineComment({ leadId, comment });

        b24StatusMsg.textContent = '✅ Success! PDF attached to lead.';
        b24StatusMsg.classList.add('text-green-600');
    } catch (error) {
        console.error('❌ Main Process Failed:', error);
        b24StatusMsg.textContent = `Error: ${error.message || 'An unknown error occurred.'}`;
        b24StatusMsg.classList.add('text-red-600');
    } finally {
        attachToLeadButton.disabled = false;
        attachBtnText.textContent = 'Attach to Lead';
    }
}

/* ==============================
 * Button & Event Handlers
 * ============================== */
whatsappButton.addEventListener('click', async () => {
    validateAndClampPrice();
    const quoteNum = `PCI-202509-${Math.floor(Math.random() * 9000) + 1000}`;
    const pdfBlob = await generateCustomPdfBlob(quoteNum);
    const pdfFile = new File([pdfBlob], `Premier-Choice-Plan-${currentCalculations.clientName.replace(/\s/g, '-')}.pdf`, { type: 'application/pdf' });
    const phoneNumber = whatsappNumberInput.value.replace(/\D/g, '');
    let textSummary = `*Payment Plan for ${currentCalculations.clientName}*\n\n*Project:* ${currentCalculations.projectName}\n`;
    // ... (rest of whatsapp logic)
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        navigator.share({ files: [pdfFile], title: 'Premier Choice Payment Plan', text: textSummary }).catch(err => console.error(err));
    } else {
        if (phoneNumber) {
            window.open(`https://api.whatsapp.com/send?phone=${phoneNumber}&text=${encodeURIComponent(textSummary)}`, '_blank');
        } else {
            alert('Your browser does not support file sharing.');
        }
    }
});

exportPdfButton.addEventListener('click', async () => {
    validateAndClampPrice();
    const quoteNum = `PCI-202509-${Math.floor(Math.random() * 9000) + 1000}`;
    const pdfBlob = await generateCustomPdfBlob(quoteNum);
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Payment-Plan-${currentCalculations.clientName.replace(/\s/g, '-')}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
});

if (attachToLeadButton) {
    attachToLeadButton.addEventListener('click', generateAndAttachPdf);
}

// --- Input Event Listeners ---
projectNameSelect.addEventListener('input', calculate);
propertyTypeSelect.addEventListener('input', calculate);
calculationModeSelect.addEventListener('change', toggleCalculationMode);
paymentConditionSelect.addEventListener('change', calculate);
downpaymentPercentageInput.addEventListener('input', calculate);
possessionPercentageSelect.addEventListener('input', calculate);
installmentDurationSelect.addEventListener('input', calculate);
clientNameInput.addEventListener('input', calculate);
plotSizeSelect.addEventListener('change', handlePlotSizeChange);
totalPriceInput.addEventListener('input', calculate);
totalPriceInput.addEventListener('change', validateAndClampPrice);
netAreaInput.addEventListener('input', calculate);
perSqFtPriceInput.addEventListener('input', calculate);

// --- Mobile Tab Logic ---
if (tabCalc) {
    tabCalc.addEventListener('click', () => {
        leftPanel.classList.remove('hidden');
        rightPanel.classList.add('hidden');
        tabCalc.classList.add('text-pci-blue', 'border-pci-blue');
        tabCalc.classList.remove('text-gray-500');
        tabSummary.classList.remove('text-pci-blue', 'border-pci-blue');
        tabSummary.classList.add('text-gray-500');
    });
    tabSummary.addEventListener('click', () => {
        leftPanel.classList.add('hidden');
        rightPanel.classList.remove('hidden');
        tabSummary.classList.add('text-pci-blue', 'border-pci-blue');
        tabSummary.classList.remove('text-gray-500');
        tabCalc.classList.remove('text-pci-blue', 'border-pci-blue');
        tabCalc.classList.add('text-gray-500');
    });
}

/* ==============================
 * Initial State + Bitrix init
 * ============================== */
document.addEventListener('DOMContentLoaded', () => {
    toggleCalculationMode();

    if (typeof BX24 !== 'undefined') {
        BX24.init(async () => {
            console.log("🏁 BX24.init() completed.");
            if (attachToLeadButton) {
                attachToLeadButton.disabled = false;
                b24StatusMsg.textContent = 'Ready to attach.';
            }
            try {
                const placementInfo = BX24.placement.info();
                const leadId = placementInfo?.options?.ID;
                if (!leadId) {
                    console.warn('⚠️ No leadId found; pre-fill will not work.');
                    return;
                }
                const { item: lead } = await b24('crm.item.get', { entityTypeId: B24_LEAD_ENTITY_TYPE_ID, id: leadId, select: ['title'] });
                if (lead && lead.title) {
                    const leadTitle = lead.title.trim();
                    if (leadTitle && !clientNameInput.value) {
                        clientNameInput.value = leadTitle;
                        calculate();
                    }
                }
            } catch (error) {
                console.error("❌ Error fetching initial lead data:", error);
            }
        });
    } else {
        // Fallback for when not in Bitrix24
        console.log("Not in Bitrix24 context. Running calculator standalone.");
        calculate();
    }
});