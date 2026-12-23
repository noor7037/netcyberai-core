import { HindiLanding } from '@/components/hindi/HindiLanding';
import { buildMetadata, pageMeta } from '@/lib/seo';
import { focusAppName, productName, studentAppName, teacherAppName } from '@/lib/site-config';

export const metadata = buildMetadata(pageMeta.hiSchoolManagement);

export default function HindiSchoolManagementPage() {
  return (
    <HindiLanding
      meta={pageMeta.hiSchoolManagement}
      h1="स्कूल मैनेजमेंट सॉफ्टवेयर: पूरा स्कूल, एक ही रिकॉर्ड पर"
      lead={`${productName} एक सच में AI-पावर्ड स्कूलिंग इकोसिस्टम है: स्कूल मैनेजमेंट (ERP), शिक्षकों के लिए ${teacherAppName}, और छात्रों व अभिभावकों के लिए ${focusAppName} के साथ ${studentAppName}। रजिस्टर, अलग-अलग Excel शीट और क्लास के WhatsApp ग्रुप की जगह, स्कूल का हर काम एक ही रिकॉर्ड पर चलता है।`}
      sections={[
        {
          heading: 'ऑफ़िस और प्रिंसिपल के लिए',
          items: [
            'छात्रों का रिकॉर्ड, CSV से इम्पोर्ट, दस्तावेज़ स्कैन करके भरना, और QR वाले ID कार्ड',
            'फीस, छूट, RTE और रसीद; UPI भुगतान सीधे स्कूल के अपने बैंक खाते में',
            'एडमिशन की पूछताछ और फ़ॉलो-अप',
            'TC, बोनाफाइड और चरित्र प्रमाणपत्र रिकॉर्ड से, QR से जाँच के साथ',
            'प्रिंसिपल डैशबोर्ड, जहाँ हर संख्या खोलने पर पूरी सूची दिखती है',
            'UDISE+ और APAAR के लिए छात्रों के डेटा की जाँच',
          ],
        },
        {
          heading: `शिक्षकों के लिए (${teacherAppName})`,
          items: [
            'फ़ोन से हाज़िरी और होमवर्क',
            'परीक्षा के अंक और रिपोर्ट कार्ड, एक ही रिकॉर्ड से',
            'टाइमटेबल, और छुट्टी पर गए शिक्षक की जगह बदली का सुझाव अपने आप',
            'स्कूल ऐप में हिन्दी / English बदलने का बटन',
          ],
        },
      ]}
      note={`अभिभावकों को WhatsApp पर अनुपस्थिति, फीस और रोज़ की पढ़ाई के संदेश तैयार हैं, और स्कूल का अपना WhatsApp नंबर Meta से मंज़ूर होते ही शुरू होते हैं। तब तक फीस रिमाइंडर ईमेल से जाते हैं। हर संदेश एक-एक अभिभावक को, उनकी सहमति (DPDP) के साथ जाता है; किसी का नंबर किसी ग्रुप में नहीं दिखता। हर स्कूल पायलट मोड में शुरू होता है, ताकि आपके तैयार होने से पहले कोई संदेश अभिभावक तक न पहुँचे।`}
      englishHref="/products/school-management"
      englishLabel="Read this in English"
    />
  );
}
