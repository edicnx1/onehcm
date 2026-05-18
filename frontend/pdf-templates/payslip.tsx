/**
 * Template de bulletin de paie
 * Utilise @react-pdf/renderer pour générer des PDFs
 *
 * Usage:
 * import { PDFViewer } from '@react-pdf/renderer';
 * import PayslipTemplate from '@/pdf-templates/payslip';
 *
 * <PDFViewer>
 *   <PayslipTemplate data={payslipData} />
 * </PDFViewer>
 */

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from '@react-pdf/renderer';

// Enregistrement des polices (optionnel)
// import { Font } from '@react-pdf/renderer';
// Font.register({
//   family: 'Roboto',
//   src: 'https://fonts.gstatic.com/s/roboto/v20/KFOmCnqEu92Fr1Mu4mxP.ttf',
// });

const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: 30,
  },
  header: {
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#000',
    paddingBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    backgroundColor: '#F5F5F5',
    padding: 5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  label: {
    fontSize: 11,
    color: '#666',
  },
  value: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  table: {
    marginBottom: 10,
  },
  tableRow: {
    flexDirection: 'row',
  },
  tableCol: {
    width: '25%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#000',
  },
  tableCell: {
    margin: 5,
    fontSize: 10,
  },
  tableHeader: {
    backgroundColor: '#E0E0E0',
    fontWeight: 'bold',
  },
  footer: {
    marginTop: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#000',
    fontSize: 10,
    textAlign: 'center',
  },
});

interface PayslipData {
  employeeName: string;
  employeeId: string;
  period: string;
  grossSalary: number;
  netSalary: number;
  deductions: Array<{ label: string; amount: number }>;
  earnings: Array<{ label: string; amount: number }>;
}

interface PayslipTemplateProps {
  data: PayslipData;
}

export default function PayslipTemplate({ data }: PayslipTemplateProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Bulletin de Paie</Text>
          <Text>Période: {data.period}</Text>
        </View>

        {/* Employee Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informations Employé</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Nom:</Text>
            <Text style={styles.value}>{data.employeeName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Matricule:</Text>
            <Text style={styles.value}>{data.employeeId}</Text>
          </View>
        </View>

        {/* Earnings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Gains</Text>
          <View style={styles.table}>
            <View style={styles.tableRow}>
              <View style={styles.tableCol}>
                <Text style={[styles.tableCell, styles.tableHeader]}>Libellé</Text>
              </View>
              <View style={styles.tableCol}>
                <Text style={[styles.tableCell, styles.tableHeader]}>Montant</Text>
              </View>
            </View>
            {data.earnings.map((earning, index) => (
              <View style={styles.tableRow} key={index}>
                <View style={styles.tableCol}>
                  <Text style={styles.tableCell}>{earning.label}</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.tableCell}>{earning.amount.toLocaleString()} FCFA</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Deductions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Déductions</Text>
          <View style={styles.table}>
            <View style={styles.tableRow}>
              <View style={styles.tableCol}>
                <Text style={[styles.tableCell, styles.tableHeader]}>Libellé</Text>
              </View>
              <View style={styles.tableCol}>
                <Text style={[styles.tableCell, styles.tableHeader]}>Montant</Text>
              </View>
            </View>
            {data.deductions.map((deduction, index) => (
              <View style={styles.tableRow} key={index}>
                <View style={styles.tableCol}>
                  <Text style={styles.tableCell}>{deduction.label}</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.tableCell}>{deduction.amount.toLocaleString()} FCFA</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Résumé</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Salaire Brut:</Text>
            <Text style={styles.value}>{data.grossSalary.toLocaleString()} FCFA</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Salaire Net:</Text>
            <Text style={[styles.value, { fontSize: 14, color: '#0066CC' }]}>
              {data.netSalary.toLocaleString()} FCFA
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>Ce document est généré automatiquement par CNXOne Paie</Text>
          <Text>Date de génération: {new Date().toLocaleDateString('fr-FR')}</Text>
        </View>
      </Page>
    </Document>
  );
}
