import { Injectable } from '@nestjs/common';
//import puppeteer from 'puppeteer'
import * as dayjs from 'dayjs';
import * as path from 'path';
import * as fs from 'fs';
import { RedisIdService } from '../../services/utils/redis-id.service';
import { chromium } from 'playwright';

interface ItemProps {
  name: string;
  ref: string;
  value: string;
  description: string;
  date: string;
}

@Injectable()
export class ReceiptService {
  //private receiptNumber = 1852

  constructor(private readonly redis: RedisIdService) {}

  /*private getNextReceiptNumber(): number {
    this.receiptNumber += 1
    return this.receiptNumber
  }*/

  private getSignatureBase64(): string {
    const filePath = path.resolve(__dirname, '../../assets/signature.png');
    const file = fs.readFileSync(filePath);

    return `data:image/png;base64,${file.toString('base64')}`;
  }

  private formatDate(date: Date): string {
    return dayjs(date).format('DD / MM / YYYY');
  }

  private formatPeriod(date: Date): string {
    return dayjs(date).format('MM / YYYY');
  }

  private formatValue(value: number): string {
    if (!value || isNaN(value)) return '';

    return Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
    }).format(value / 100);
  }

  private buildHTML(data: {
    receiptNumber: number;
    date: string;
    period: string;
    item?: ItemProps;
  }): string {
    const signature = this.getSignatureBase64();
    const escape = (value: string | number | undefined): string =>
      String(value ?? '').replace(
        /[&<>"']/g,
        (char) =>
          ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
          })[char]!,
      );

    return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Recibo nº ${escape(data.receiptNumber)}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #252b30; background: #fff; font-family: Arial, Helvetica, sans-serif; font-size: 10pt; line-height: 1.55; }
    .page { width: 210mm; min-height: 296mm; padding: 18mm 20mm 12mm; display: flex; flex-direction: column; }
    header { display: flex; justify-content: space-between; align-items: flex-start; gap: 10mm; padding-bottom: 7mm; border-bottom: 2px solid #293e46; }
    .eyebrow, .label, h2, th { font-size: 8pt; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; color: #59676d; }
    .eyebrow { margin-bottom: 3mm; }
    h1 { font-size: 30pt; line-height: 1.1; font-weight: 400; letter-spacing: -1px; margin: 0 0 2mm; color: #21363e; }
    .subtitle { font-size: 11pt; color: #59676d; }
    .document-meta { text-align: right; padding-top: 1mm; flex-shrink: 0; }
    .number { font-size: 14pt; color: #21363e; margin-bottom: 4mm; font-variant-numeric: tabular-nums; }
    .date { font-size: 10pt; margin-top: 1mm; }
    section { margin-top: 7mm; break-inside: avoid; }
    h2 { margin: 0 0 4mm; }
    .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 10mm; }
    .party + .party { border-left: 1px solid #dce1e3; padding-left: 8mm; }
    .name { font-size: 11pt; font-weight: 600; margin-bottom: 2mm; line-height: 1.45; overflow-wrap: anywhere; }
    .detail { font-size: 9pt; color: #596168; margin-top: 1mm; }
    .service { border-top: 1px solid #dce1e3; padding-top: 7mm; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th { text-align: left; padding: 0 0 3mm; border-bottom: 1px solid #dce1e3; }
    td { padding: 4mm 0; vertical-align: top; border-bottom: 1px solid #dce1e3; overflow-wrap: anywhere; }
    th:last-child, td:last-child { text-align: right; width: 33%; padding-left: 6mm; }
    .service-name { font-weight: 600; font-size: 11pt; }
    .service-description { color: #596168; font-size: 9pt; margin-top: 1mm; }
    .reference { margin-top: 2mm; font-size: 9pt; color: #596168; }
    .payment { display: flex; justify-content: space-between; align-items: center; gap: 6mm; padding: 5mm 6mm; margin-top: 6mm; background: #f2f5f4; border-left: 3px solid #3e595c; }
    .payment-method { font-size: 9pt; margin-top: 1mm; }
    .total { text-align: right; flex-shrink: 0; }
    .amount { font-size: 23pt; line-height: 1.3; font-weight: 600; color: #21363e; margin-top: 1mm; font-variant-numeric: tabular-nums; }
    .declaration { margin-top: 8mm; }
    .declaration p { margin: 0; line-height: 1.8; }
    .closing { margin-top: 7mm; break-inside: avoid; }
    .location { text-align: center; font-size: 9pt; color: #596168; }
    .signature { width: 76mm; margin: 6mm auto 0; text-align: center; }
    .signature img { display: block; width: 34mm; height: 18mm; object-fit: contain; margin: 0 auto 1mm; }
    .signature-name { border-top: 1px solid #8d999e; padding-top: 3mm; font-size: 10pt; font-weight: 600; }
    .signature-caption { font-size: 8pt; color: #596168; margin-top: 1mm; }
    footer { margin-top: auto; padding-top: 5mm; }
    .footer-inner { border-top: 1px solid #dce1e3; padding-top: 3mm; display: flex; justify-content: space-between; gap: 5mm; font-size: 8pt; color: #596168; }
  </style>
</head>
<body>
  <main class="page">
    <header>
      <div>
        <div class="eyebrow">Comprovante de recebimento</div>
        <h1>Recibo</h1>
        <div class="subtitle">Prestação de serviços</div>
      </div>
      <div class="document-meta">
        <div class="number">Nº ${escape(data.receiptNumber)}</div>
        <div class="label">Data de emissão</div>
        <div class="date">${escape(data.date)}</div>
      </div>
    </header>

    <section class="parties" aria-label="Identificação das partes">
      <div class="party">
        <h2>Prestador · Recebedor</h2>
        <div class="name">Ericsson Gomes</div>
        <div class="detail">CPF: 145.107.527-84</div>
        <div class="detail">contato@ericssongomes.com</div>
        <div class="detail">(21) 96629-6556</div>
      </div>
      <div class="party">
        <h2>Contratante · Pagador</h2>
        <div class="name">SoluRH — Soluções em Recursos Humanos</div>
        <div class="detail">CNPJ: 64.503.996/0001-30</div>
      </div>
    </section>

    <section class="service">
      <h2>Serviço prestado</h2>
      <table>
        <thead><tr><th scope="col">Descrição</th><th scope="col">Período de referência</th></tr></thead>
        <tbody><tr>
          <td>
            <div class="service-name">${escape(data.item?.name)}</div>
            <div class="service-description">${escape(data.item?.description)}</div>
            <div class="reference">Referência: ${escape(data.item?.ref)}</div>
          </td>
          <td>${escape(data.period)}</td>
        </tr></tbody>
      </table>
      <div class="payment">
        <div>
          <div class="label">Forma de pagamento</div>
          <div class="payment-method">Pix · Chave: (21) 96629-6556</div>
        </div>
        <div class="total">
          <div class="label">Valor recebido</div>
          <div class="amount">${escape(data.item?.value)}</div>
        </div>
      </div>
    </section>

    <section class="declaration">
      <h2>Declaração de recebimento</h2>
      <p>Declaro ter recebido de <strong>SoluRH — Soluções em Recursos Humanos</strong>,
      inscrita no CNPJ sob o nº 64.503.996/0001-30, a quantia de
      <strong>${escape(data.item?.value)}</strong>, referente ao serviço e ao período
      descritos neste recibo.</p>
    </section>

    <div class="closing">
      <div class="location">Rio de Janeiro/RJ, ${escape(data.date)}</div>
      <div class="signature">
        <img src="${signature}" alt="Assinatura de Ericsson Gomes" />
        <div class="signature-name">Ericsson Gomes</div>
        <div class="signature-caption">CPF: 145.107.527-84 · Prestador de serviços</div>
      </div>
    </div>

    <footer><div class="footer-inner">
      <span>Ericsson Gomes · contato@ericssongomes.com</span>
      <span>Recibo nº ${escape(data.receiptNumber)}</span>
    </div></footer>
  </main>
</body>
</html>
`;
  }

  async generate(): Promise<Buffer> {
    const now = new Date();

    const receiptNumber = await this.redis.generate();
    const date = this.formatDate(now);
    const period = this.formatPeriod(now);

    const mensal: ItemProps = {
      name: 'Manutenção Mensal',
      ref: 'solurh.pro',
      value: this.formatValue(10000),
      description: 'Manutenção mensal do site',
      date,
    };

    const item: ItemProps = {
      name: 'Renovação de Domínio',
      ref: 'solurh.pro',
      value: this.formatValue(16710),
      description: 'Renovação anual de domínio',
      date,
    };

    const html = this.buildHTML({
      receiptNumber,
      date,
      period,
      item: mensal,
    });

    /*const browser = await puppeteer.launch({
      executablePath: '/usr/bin/chromium',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      headless: true
    })*/
    const browser = await chromium.launch({
      args: ['--no-sandbox'],
    });

    const page = await browser.newPage();
    await page.setContent(html /*,{ waitUntil: 'networkidle0'}*/);

    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
    });

    await browser.close();

    return Buffer.from(pdf);
  }
}
